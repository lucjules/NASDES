#!/usr/bin/env node
'use strict';
/* Banc du lot R11 (refonte) : garage et personnalisation.
   A. Garage 3D : ouvert depuis l'accueil (entrée Garage de la barre), la voiture dans le box à côté du panneau ; ⟲ ⟳, vues casque et jante ;
      téléphone en portrait.
   B. Codes de livrée : une livrée complète (tous les champs, autocollants, numéro) → code OVL2 → livrée remise à zéro → code collé
      et importé par le panneau : même livrée champ par champ et même voiture (empreinte de toute la géométrie et des couleurs).
      Un code abîmé est refusé ; un ancien code OVL1 est lu ; sur un profil neuf, les éléments pas encore gagnés sont listés.
   C. Collection : profil neuf, puis tous les trophées ; un élément verrouillé ne se choisit pas.
   D. Règlement : carrière sous contrat → couleur de l'écurie en course, ta livrée au garage ; numéro peu lisible → contour épais.
   E. Performances : la même course (même graine) avec la livrée de base et avec la livrée la plus chargée : arrivée identique.
   --avant : sur une version sans garage 3D, seulement les captures « avant ».
   Usage : node tools/harness/garage.js [--shots=docs/refonte/R11] [--prefix=apres] [--out=f.txt] [--lang=fr|en] [--skip=A,B,C,D,E] [--avant] */
const path = require('path');
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const SKIP = arg('skip', '').split(','), SHOTS = arg('shots', ''), PREFIX = arg('prefix', 'apres'), OUT = arg('out', ''), LANG = arg('lang', 'fr'), AVANT = process.argv.includes('--avant'), KEY = 'ovalia.save.v3';
const lines = [], fails = [];
const say = (s) => { lines.push(s); console.log(s); };
const fail = (s) => { fails.push(s); say('  ÉCHEC : ' + s); };
const storage = (meta) => ({ [KEY]: JSON.stringify({ v: 3, opt: { quality: 3, qv: 3, qualy: 0, tvintro: 0, lang: LANG === 'en' ? 2 : 1 }, meta: Object.assign({ tuto: 1, seen: { how: 1, intro: 1 } }, meta || {}) }) });
const ALLACH = () => { const G = NASDES.Game, m = G.root.meta; for (const a of ACH) m.ach[a.id] = 1; G.persist(); };
const shot = async (page, name) => { if (!SHOTS) return; await page.evaluate(() => NASDES.Game.render()); await page.screenshot({ path: path.join(SHOTS, PREFIX + '-' + name + '.jpg'), type: 'jpeg', quality: 82 }); };
const tap = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return true; }, sel);
/* livrée la plus chargée : tous les champs hors des valeurs de base */
const RICH = { c: 11, a: 3, pat: 4, bc: -1, ac: -1, font: 5, ncol: 2, rim: 2, wing: 2, logo: 3, z3: 0x334455, rimSt: 5, tyre: 2, neon: 3, lamp: 5, lampC: 0x77aaff, hc1: 0xe11d48, hc2: 0x22c55e, hpat: 4, suit: 0x123456, glv: 0xabcdef, gst: 1, npos: 1, nout: 1, nsh: 1, snd: 2, kit: 2, smk: 3,
  stk: [{ s: 3, c: 0xff8800, z: 1, u: 2, v: -1, r: 3, a: 2 }, { s: 6, c: 0xffffff, z: 2, u: 0, v: 3, r: 1, a: 0 }], num: 77 };
/* empreinte de la voiture du joueur : positions et couleurs de chaque maillage visible, matériaux du numéro et des autocollants */
const PRINT = () => {
  const G = NASDES.Game, p = G.player; let h = 0x811c9dc5, n = 0; const mix = (v) => { h ^= (Math.round(v * 1000) | 0); h = Math.imul(h, 0x01000193) >>> 0; n++; };
  p.group.updateMatrixWorld(true);
  p.group.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const g = o.geometry; for (const k of ['position', 'color']) { const a = g.attributes[k]; if (a) for (let i = 0; i < a.array.length; i += 7) mix(a.array[i]); }
    const mt = Array.isArray(o.material) ? o.material : [o.material]; for (const q of mt) { if (q.color) mix(q.color.getHex()); if (q.map && q.map.image && q.map.image.toDataURL) { const s = q.map.image.toDataURL(); for (let i = 0; i < s.length; i += 97) mix(s.charCodeAt(i)); } }
  });
  return { h: (h >>> 0).toString(16), n, color: p.color, num: p.num };
};

async function partA(br) {
  say('A. Garage 3D');
  for (const vp of [{ width: 1280, height: 720, tag: '' }, { width: 390, height: 844, tag: '-telephone', touch: true }]) {
    const { ctx, page, errs } = await L.open(br, 'fixedres=1', { storage: storage(), viewport: { width: vp.width, height: vp.height }, touch: !!vp.touch, locale: LANG === 'en' ? 'en-US' : 'fr-FR' });
    await page.waitForTimeout(900);
    await page.evaluate(() => { const G = NASDES.Game; G.showTitle && G.showTitle(); });
    await page.waitForTimeout(200);
    const ok = await tap(page, '#tGar'); await page.waitForTimeout(300);
    const s = await page.evaluate(() => { const G = NASDES.Game; return { panel: G.panelOpen && G.panelKind, g3: document.body.classList.contains('garage3d'), on: typeof Garage !== 'undefined' && Garage.on(G), bar: !!document.querySelector('#pnR .g3'), coll: (document.querySelector('#pnR .coll h3') || {}).textContent || '' }; });
    if (!ok || s.panel !== 'paint') { fail('A' + vp.tag + ' : l\'entrée Garage n\'ouvre pas la personnalisation'); await ctx.close(); continue; }
    if (!s.on || !s.g3 || !s.bar) fail('A' + vp.tag + ' : pas de garage 3D (' + JSON.stringify(s) + ')');
    await page.waitForTimeout(400); await shot(page, 'garage' + vp.tag);
    /* les onglets : chacun montre ses cartes, et chaque carte se trouve dans au moins un onglet */
    const tb = await page.evaluate(() => {
      const G = NASDES.Game, C = () => [...document.querySelectorAll('#panel .pcard')].filter((e) => !e.classList.contains('g3')), ids = [...document.querySelectorAll('#pnTabs .qtab')].map((e) => e.dataset.pn), seen = new Set(), empty = [], out = [];
      for (const id of ids) { G.panelAct(id); C().forEach((e, i) => { if (e.offsetHeight) seen.add(i); }); if (!C().some((e) => e.offsetHeight)) empty.push(id); const t = document.querySelector('#pnTabs .on').getBoundingClientRect(); if (t.left < 0 || t.right > innerWidth) out.push(id); }
      const n = C().length; G.panelAct(ids[0]); return { tabs: ids.length, n, seen: seen.size, empty, out, bar: document.getElementById('mbar').parentElement.id };
    });
    if (tb.tabs !== 9 || tb.n !== tb.seen || tb.empty.length || tb.out.length || tb.bar !== 'panel') fail('A' + vp.tag + ' : onglets du garage ' + JSON.stringify(tb));
    const y0 = await page.evaluate(() => Garage.V.yaw); await tap(page, '[data-pn="g3.turn:1"]'); const y1 = await page.evaluate(() => Garage.V.yaw);
    if (!(Math.abs(y1 - y0 - 0.5) < 0.05)) fail('A' + vp.tag + ' : ⟳ ne tourne pas la voiture (' + y0 + ' → ' + y1 + ')');
    await tap(page, '[data-pn="g3.view:helmet"]'); await page.waitForTimeout(300); await shot(page, 'garage-casque' + vp.tag);
    const v = await page.evaluate(() => Garage.V.view), Lc = await page.evaluate(() => { const g = Showroom.scene && Showroom.scene.children.find((c) => c.userData && c.userData.L); return g ? +g.userData.L.toFixed(2) : 0; });
    await tap(page, '[data-pn="g3.view:wheel"]'); await page.waitForTimeout(300); if (!vp.tag) await shot(page, 'garage-jante');
    say('  ' + vp.width + ' × ' + vp.height + ' : panneau ouvert, garage 3D ' + (s.on ? 'oui' : 'non') + ', « ' + s.coll + ' », ⟳ ' + (y1 - y0).toFixed(2) + ' rad, vue « ' + v + ' » · voiture du box : ' + Lc + ' m (diagonale)');
    await tap(page, '#pnBack'); await page.waitForTimeout(150);
    const c = await page.evaluate(() => ({ g3: document.body.classList.contains('garage3d'), panel: NASDES.Game.panelOpen }));
    if (c.g3 || c.panel) fail('A' + vp.tag + ' : RETOUR ne referme pas le garage');
    if (errs.length) fail('A' + vp.tag + ' : erreurs ' + errs.slice(0, 2).join(' / '));
    await ctx.close();
  }
}

async function partB(br) {
  say('B. Codes de livrée');
  const { ctx, page, errs } = await L.open(br, 'fixedres=1', { storage: storage(), locale: LANG === 'en' ? 'en-US' : 'fr-FR' });
  await page.waitForTimeout(900);
  await page.evaluate(ALLACH);
  const r = await page.evaluate(([RICH, PRINTs]) => {
    const PRINT = eval('(' + PRINTs + ')'), G = NASDES.Game, m = G.root.meta;
    G.openPanel('paint');
    Object.assign(m.paint, JSON.parse(JSON.stringify(RICH))); G.applyPaint(); const fp0 = PRINT();
    const want = JSON.stringify(Object.assign(custCopy(m.paint), { num: m.paint.num }));
    G.panelAct('cu.code'); G.renderPanel(); const code = G.lvCode;
    /* remise à zéro : livrée de base */
    const base = { c: 0, a: 0, pat: 1, bc: -1, ac: -1, font: 0, ncol: 0, rim: 0, wing: 0, logo: -1, z3: -1, rimSt: 0, tyre: 0, neon: -1, lamp: 0, lampC: 0xffffff, hc1: -1, hc2: -1, hpat: 0, suit: -1, glv: -1, gst: 0, npos: 0, nout: 0, nsh: 0, snd: 0, kit: 0, smk: 0, stk: [], num: 24 };
    Object.assign(m.paint, base); G.applyPaint(); const fpB = PRINT();
    /* collé dans le panneau, puis « Importer la livrée » */
    document.getElementById('lvImp').value = '  ' + code.slice(0, 20) + '\n' + code.slice(20) + '  ';
    document.querySelector('[data-pn="cu.imp"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    const fp1 = PRINT(), got = JSON.stringify(Object.assign(custCopy(m.paint), { num: m.paint.num }));
    /* code abîmé : un caractère changé */
    const k = Math.floor(code.length / 2), bad = code.slice(0, k) + (code[k] === 'A' ? 'B' : 'A') + code.slice(k + 1);
    const badRead = readLiveryCode(bad, m);
    /* ancien code OVL1 (sans numéro ni contrôle) */
    const o1 = 'OVL1:' + btoa(unescape(encodeURIComponent(JSON.stringify(custCopy(RICH))))).replace(/=+$/, ''), r1 = readLiveryCode(o1, m);
    G.closePanel();
    return { code, len: code.length, fp0, fpB, fp1, same: want === got, diff: want === got ? '' : want + ' ≠ ' + got, bad: badRead === null, ovl1: !!r1 && r1.pat === RICH.pat && r1.hpat === RICH.hpat && r1.num === undefined };
  }, [RICH, PRINT.toString()]);
  say('  code : ' + r.code.slice(0, 34) + '… (' + r.len + ' caractères)');
  say('  empreinte de la voiture : d\'origine ' + r.fp0.h + ' (' + r.fp0.n + ' valeurs, #' + r.fp0.num + ') · remise à zéro ' + r.fpB.h + ' (#' + r.fpB.num + ') · après import ' + r.fp1.h + ' (#' + r.fp1.num + ')');
  if (r.fp0.h === r.fpB.h) fail('B : la remise à zéro ne change pas la voiture (empreinte inutile)');
  if (r.fp1.h !== r.fp0.h || r.fp1.n !== r.fp0.n) fail('B : la voiture importée n\'est pas la même');
  if (!r.same) fail('B : livrée importée différente : ' + r.diff.slice(0, 400));
  say('  livrée importée identique champ par champ : ' + (r.same ? 'oui' : 'non') + ' · même voiture : ' + (r.fp1.h === r.fp0.h ? 'oui' : 'non') + ' · code abîmé refusé : ' + (r.bad ? 'oui' : 'non') + ' · ancien code OVL1 lu : ' + (r.ovl1 ? 'oui' : 'non'));
  if (!r.bad) fail('B : un code abîmé est accepté');
  if (!r.ovl1) fail('B : un ancien code OVL1 n\'est pas lu');
  await ctx.close();
  /* profil neuf : ce qui n'est pas gagné est listé et remis au réglage de base */
  const f = await L.open(br, 'fixedres=1', { storage: storage(), locale: LANG === 'en' ? 'en-US' : 'fr-FR' });
  await f.page.waitForTimeout(900);
  const n = await f.page.evaluate((code) => {
    const G = NASDES.Game, m = G.root.meta; G.openPanel('paint');
    const toasts = []; const t0 = G.toast; G.toast = function (s) { toasts.push(String(s)); return t0.apply(this, arguments); };
    document.getElementById('lvImp').value = code; document.querySelector('[data-pn="cu.imp"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    const o = readLiveryCode(code, m); G.closePanel();
    return { locked: o._locked, toast: toasts[toasts.length - 1] || '', pat: m.paint.pat, hpat: m.paint.hpat, num: m.paint.num };
  }, r.code);
  say('  profil neuf : ' + n.locked.length + ' élément(s) pas encore gagné(s) remis au réglage de base (' + n.locked.join(', ') + ') · message « ' + n.toast + ' » · numéro repris : #' + n.num);
  if (!n.locked.length || !/remis/.test(n.toast + (LANG === 'en' ? ' remis' : ''))) fail('B : profil neuf, les éléments verrouillés ne sont pas signalés');
  if (n.num !== 77) fail('B : le numéro du code n\'est pas repris');
  if (errs.length || f.errs.length) fail('B : erreurs ' + errs.concat(f.errs).slice(0, 2).join(' / '));
  await f.ctx.close();
}

async function partC(br) {
  say('C. Collection');
  const { ctx, page, errs } = await L.open(br, 'fixedres=1', { storage: storage(), locale: LANG === 'en' ? 'en-US' : 'fr-FR' });
  await page.waitForTimeout(900);
  const r = await page.evaluate(() => {
    const G = NASDES.Game, m = G.root.meta, count = () => { const C = Garage.collection(m); return { got: C.reduce((a, g) => a + g.items.filter((x) => x.ok).length, 0), all: C.reduce((a, g) => a + g.items.length, 0), by: C.map((g) => g.id + ' ' + g.items.filter((x) => x.ok).length + '/' + g.items.length).join(', ') }; };
    const a = count(); G.openPanel('paint');
    const toasts = []; const t0 = G.toast; G.toast = function (s) { toasts.push(String(s)); return t0.apply(this, arguments); };
    const before = m.paint.hpat; G.panelAct('cu.set:hpat=4'); const refused = m.paint.hpat === before;
    const lock = document.querySelectorAll('#pnR .chip.lock').length;
    for (const x of ACH) m.ach[x.id] = 1; m.kit = Object.fromEntries(Argent.KIT.map((q) => q.id).concat(EPREUVES.filter((e) => e.gift).map(Epreuves.giftId)).map((id) => [id, 1])) /* casques achetés en carrière, casques et livrées gagnés sur invitation */; m.fun = Object.assign({ st: 0, n: 0, k: 0, s: 0 }, m.fun, { ow: [63, 63] }) /* karts et tenues fun achetés */; m.lv = 1e6 /* motifs, casques et gants du niveau de joueur */; for (const k of CATEGORIES) m.kit['ed_' + k.id] = 1; G.renderPanel(); const b = count();
    G.panelAct('cu.set:hpat=4'); const taken = m.paint.hpat === 4; const lock2 = document.querySelectorAll('#pnR .chip.lock').length;
    G.closePanel();
    return { a, b, refused, taken, lock, lock2, toast: toasts[0] || '' };
  });
  say('  profil neuf : ' + r.a.got + '/' + r.a.all + ' (' + r.a.by + ') · ' + r.lock + ' puces verrouillées · casque « Couronne » refusé : ' + (r.refused ? 'oui' : 'non') + ' (« ' + r.toast + ' »)');
  say('  tous les trophées : ' + r.b.got + '/' + r.b.all + ' · « Couronne » choisi : ' + (r.taken ? 'oui' : 'non') + ' · puces verrouillées : ' + r.lock2);
  if (!r.refused || !r.taken || r.b.got !== r.b.all || r.lock2 || !r.lock) fail('C : collection incohérente');
  if (errs.length) fail('C : erreurs ' + errs.slice(0, 2).join(' / '));
  await ctx.close();
}

async function partD(br) {
  say('D. Règlement en course');
  const { ctx, page, errs } = await L.open(br, 'fixedres=1', { storage: storage(), locale: LANG === 'en' ? 'en-US' : 'fr-FR' });
  await page.waitForTimeout(900);
  const r = await page.evaluate(() => {
    const G = NASDES.Game, m = G.root.meta, out = {};
    /* numéro blanc sur carrosserie blanche, sans contour */
    G.setMode('quick'); Object.assign(m.paint, { c: 5, a: 1, ncol: 0, nout: 2 }); G.startRace(3);
    const lv = G.playerLivery(), R = Garage.rules(G, lv, null, null, false); out.num = { weak: R.weak, nout: lv.nout, mat: G.player.decals && G.player.decals.material && G.player.decals.material.uuid };
    G.openPanel('paint'); out.numNote = [...document.querySelectorAll('#pnR .rules .note')].map((e) => e.textContent); out.numGarage = G.playerLivery().nout; G.closePanel();
    /* carrière sous contrat */
    Object.assign(m.paint, { c: 1, a: 0, ncol: 0, nout: 0 });
    const c = Career.start(1, 99, { cat: 'stock', skill: 50, seasonLen: 0, raceLen: 0 }); G.root.career = c; G.linkCareer(); G.enterHub(); out.mode = G.mode + ' ' + !!c.started;
    out.team = TEAMS[c.team].name; out.teamCol = TEAMS[c.team].col; out.contract = c.contractLeft;
    G.startRace(5); out.raceCol = '#' + G.player.color.toString(16).padStart(6, '0');
    G.openPanel('paint'); out.garageCol = '#' + G.player.color.toString(16).padStart(6, '0'); out.teamNote = [...document.querySelectorAll('#pnR .rules .note')].map((e) => e.textContent); G.closePanel();
    out.backCol = '#' + G.player.color.toString(16).padStart(6, '0');
    /* course rapide : ta couleur */
    G.setMode('quick'); G.startRace(6); out.quickCol = '#' + G.player.color.toString(16).padStart(6, '0'); out.own = '#' + PAINTS[1].c.toString(16).padStart(6, '0');
    return out;
  });
  say('  numéro blanc sur blanc, sans contour : peu lisible ' + (r.num.weak ? 'oui' : 'non') + ', contour en course ' + r.num.nout + ' (épais), au garage ' + r.numGarage + ' · note : « ' + (r.numNote[0] || '') + ' »');
  if (!r.num.weak || r.num.nout !== 1 || r.numGarage !== 2 || !r.numNote.length) fail('D : numéro peu lisible non corrigé en course');
  say('  carrière, contrat de ' + r.contract + ' saison(s) avec ' + r.team + ' (' + r.teamCol + ') : en course ' + r.raceCol + ', au garage ' + r.garageCol + ' (ta livrée ' + r.own + '), après le garage ' + r.backCol + ' · note : « ' + (r.teamNote[0] || '') + ' »');
  if (r.raceCol.toLowerCase() !== r.teamCol.toLowerCase() || r.garageCol !== r.own || r.backCol.toLowerCase() !== r.teamCol.toLowerCase() || !r.teamNote.length) fail('D : couleurs de l\'écurie mal appliquées');
  say('  course rapide : ' + r.quickCol + ' (ta livrée ' + r.own + ')');
  if (r.quickCol !== r.own) fail('D : en course rapide, la voiture ne garde pas ta livrée');
  if (errs.length) fail('D : erreurs ' + errs.slice(0, 2).join(' / '));
  await ctx.close();
}

async function partE(br) {
  say('E. Une livrée ne change pas les performances (même course, même graine)');
  const res = [];
  for (const [name, P] of [['livrée de base', null], ['livrée la plus chargée', RICH]]) {
    const { ctx, page } = await L.open(br, 'fixedres=1&seed=1', { storage: storage(), locale: 'fr-FR' });
    await page.waitForTimeout(900);
    res.push(await page.evaluate(([P]) => {
      running = false;
      const G = NASDES.Game, AI = NASDES.AI, m = G.root.meta; for (const a of ACH) m.ach[a.id] = 1;
      if (P) { Object.assign(m.paint, JSON.parse(JSON.stringify(P))); }
      G.hideTitle && G.hideTitle(); G.endSpecial(); G.setMode('quick'); G.trackOverride = 'road'; G.raceDiscId = 'gt'; G.startRace(31); G.race.laps = 2; G.race.state = 'menu'; G.beginRace(); if (typeof Tele !== 'undefined') Tele.skip();
      AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, d) => AI.control(c, d, G); G.playerCtrl = G.player.ctrl;
      for (let i = 0; i < 60 * 600 && G.race.state !== 'finished'; i++) G.update(1 / 60);
      const p = G.player;
      return { lv: JSON.stringify(G.playerLivery()).length, wing: G.playerLivery().wing, fin: G.cars.filter((c) => c.finished).sort((a, b) => a.finishPos - b.finishPos).map((c) => (c === G.player ? 'toi' : c.num) + ':' + c.finishTime.toFixed(4)).join(' '), me: p.finishPos + ' ' + (p.finishTime || 0).toFixed(4) + ' meilleur ' + (p.bestLap || 0).toFixed(4) };
    }, [P]));
    await ctx.close();
    say('  ' + name.padEnd(24) + ' aileron ' + res[res.length - 1].wing + ' · toi : ' + res[res.length - 1].me);
  }
  const same = res[0].fin === res[1].fin && res[0].me === res[1].me;
  say('  arrivée complète identique : ' + (same ? 'oui' : 'NON') + ' (' + res[0].fin.split(' ').slice(0, 4).join(' ') + ' …)');
  if (!same) { fail('E : la livrée change la course'); say('    ' + res[0].fin); say('    ' + res[1].fin); }
}

async function avant(br) {
  say('Captures « avant »');
  for (const vp of [{ width: 1280, height: 720, tag: '' }, { width: 390, height: 844, tag: '-telephone', touch: true }]) {
    const { ctx, page } = await L.open(br, 'fixedres=1', { storage: storage(), viewport: { width: vp.width, height: vp.height }, touch: !!vp.touch, locale: 'fr-FR' });
    await page.waitForTimeout(900); await page.evaluate(() => { const G = NASDES.Game; G.showTitle && G.showTitle(); }); await page.waitForTimeout(200);
    await tap(page, '#tGar'); await page.waitForTimeout(500); await shot(page, 'garage' + vp.tag);
    await ctx.close();
  }
}

(async () => {
  const t0 = Date.now(), br = await L.browser();
  try {
    if (AVANT) await avant(br);
    else for (const [k, f] of [['A', partA], ['B', partB], ['C', partC], ['D', partD], ['E', partE]]) if (!SKIP.includes(k)) await f(br);
  } catch (e) { fail('exception : ' + (e && e.stack || e)); }
  await br.close(); L.close();
  say((fails.length ? fails.length + ' ÉCHEC(S)' : 'TOUT PASSE') + ' · ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  if (OUT) require('fs').writeFileSync(OUT, lines.join('\n') + '\n');
  process.exit(fails.length ? 1 : 0);
})();

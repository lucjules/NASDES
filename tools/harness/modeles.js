'use strict';
/* Les modèles de voitures d'une même catégorie (js/05s-modeles.js, docs/VOITURES.md) :
   A. chaque modèle, à chaque niveau de détail : roues à la même place que la voiture d'origine, taille voisine, numéros visibles, pas plus lourd à dessiner ;
   B. en course : les deux voitures d'une écurie ont le même modèle, toutes les voitures de la catégorie sont là, « voitures identiques » donne la même à tous ;
   C. le choix du joueur : course rapide, garage, sauvegarde, valeurs folles refusées, voiture envoyée en ligne ;
   D. la carrosserie seule ne change rien à la conduite : fiche neutralisée (Fiche.apply, mesurée par fiche.js), même course, même graine, avec et sans les modèles : positions identiques.
   node tools/harness/modeles.js [--shots=dossier] */
const fs = require('fs'), path = require('path'), L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const SHOTS = arg('shots', ''); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const KEY = 'ovalia.save.v3', fails = [], fail = (s) => { fails.push(s); console.log('  ÉCHEC : ' + s); };
const storage = (meta) => ({ [KEY]: JSON.stringify({ v: 3, opt: { quality: 3, qv: 4, qualy: 0, tvintro: 0, lang: 1 }, meta: Object.assign({ tuto: 1, seen: { how: 1, intro: 1 } }, meta || {}) }) });
const shot = async (page, name) => { if (!SHOTS) return; await page.evaluate(() => NASDES.Game.render()); await page.screenshot({ path: path.join(SHOTS, name + '.jpg'), type: 'jpeg', quality: 85 }); };

(async () => {
  const br = await L.browser(), { ctx, page, errs } = await L.open(br, 'fixedres=1&seed=3', { storage: storage({ mdl: { gt: 2, hyper: 99, rx: 'x', zz: 1 } }) });

  console.log('A. Carrosseries');
  const A = await page.evaluate(() => {
    const out = [], lv0 = CarLOD.lv, sz = (g) => { g.computeBoundingBox(); return g.boundingBox.getSize(new THREE.Vector3()); };
    for (const kind of Object.keys(MODELES)) for (let lv = 0; lv <= 4; lv++) {
      CarLOD.lv = lv; let ref = null;
      MODELES[kind].forEach((m, i) => {
        const c = new Car({ num: 38, color: 0xd62839, accent: 0xf2f4f7 }); rebuildCar(c, kind, { mdl: i, pat: 'stripe' });
        const s = sz(c.geo), o = { lv, id: kind + i + ' détail ' + lv, tri: c.geo.attributes.position.count / 3, x: s.x, y: s.y, z: s.z, w: JSON.stringify(WHEEL_LOG.map((w) => (Array.isArray(w) ? w : Object.values(w)).filter((v) => typeof v === 'number').map((v) => +v.toFixed(2))).sort()), nan: c.geo.attributes.position.array.some((v) => !isFinite(v)), dec: c.decals.geometry.attributes.position.count, dim: JSON.stringify([c.hl, c.hw, c.kind]) };
        if (!i) ref = o; o.ref = ref === o ? null : { tri: ref.tri, x: ref.x, y: ref.y, z: ref.z, w: ref.w, dim: ref.dim }; out.push(o);
        c.geo.dispose(); c.decals.geometry.dispose();
      });
    }
    CarLOD.lv = lv0; return out;
  });
  const GT = A.filter((o) => /^gt0 /.test(o.id)).map((o) => o.tri);          // les plus légères (camions) peuvent rejoindre le poids d'une GT
  for (const o of A) {
    if (o.nan) fail(o.id + ' : sommet non défini'); if (!o.dec) fail(o.id + ' : pas de numéro'); const r = o.ref; if (!r) continue;
    if (o.w !== r.w) fail(o.id + ' : roues déplacées ' + o.w + ' ≠ ' + r.w); if (o.dim !== r.dim) fail(o.id + ' : taille de choc changée');
    if (Math.abs(o.x - r.x) > 0.25 || Math.abs(o.z - r.z) > 0.45 || Math.abs(o.y - r.y) > 0.45) fail(o.id + ' : taille ' + [o.x, o.y, o.z].map((v) => v.toFixed(2)) + ' pour ' + [r.x, r.y, r.z].map((v) => v.toFixed(2)));
    const lim = Math.max(r.tri * 1.25 + 320, GT[o.lv] * 1.02); if (o.tri > lim) fail(o.id + ' : ' + o.tri + ' triangles, ' + Math.round(lim) + ' au plus');
  }
  console.log('  ' + A.length + ' carrosseries');

  console.log('B. En course');
  const CATS = [['gt', 'gt'], ['hyper', 'hyper'], ['drift', 'drift'], ['rx', 'rx'], ['stock', 'stock'], ['truck', 'truck'], ['retro', 'vintage'], ['late', 'late'], ['derby', 'derby'], ['monster', 'monster'], ['tour', 'tour'], ['heavy', 'heavy']];
  const B = await page.evaluate((CATS) => {
    const G = NASDES.Game, q = Save.quick.last, out = {}, run = () => { G.setMode('quick'); G.startRace(5); return G.cars.filter((c) => !c.absent && c.kind === G.player.kind).map((c) => [c.tm, c.mdl, c === G.player]); };          // hypercar : les GT de l'autre classe ne comptent pas
    out.san = JSON.stringify(G.root.meta.mdl);
    for (const [cat, kind] of CATS) {
      q.cat = cat; q.track = DISC[CAT[cat].disc].tracks[0]; q.field = 0; q.tm = 0; q.same = 0; const a = run(), by = {}; let two = false;
      for (const [t, m, me] of a) { if (me || t < 0) continue; if (by[t] != null && by[t] !== m) two = true; by[t] = m; }
      q.same = 1; const s = new Set(run().map((x) => x[1])); q.same = 0; q.tm = 2; const e = run(), me = e.find((x) => x[2])[1]; q.tm = 0;
      out[cat] = { n: a.length, kinds: new Set(a.map((x) => x[1])).size, count: Modeles.open(kind), two, same: s.size, team: me === Modeles.ofTeam(kind, 1), own: a.find((x) => x[2])[1] === Modeles.own(G, kind) };
    }
    return out;
  }, CATS);
  if (B.san !== '{"gt":2}') fail('sauvegarde : valeurs folles gardées ' + B.san);
  for (const [k] of CATS) { const b = B[k]; console.log('  ' + k + ' ' + JSON.stringify(b)); if (b.two || b.same !== 1 || !b.team || !b.own || (k !== 'drift' && b.kinds !== b.count)) fail(k + ' : ' + JSON.stringify(b)); }

  console.log('C. Le choix');
  await page.evaluate(() => { const G = NASDES.Game, q = Save.quick.last; q.cat = 'gt'; q.track = 'road'; G.race.state = 'menu'; G.showQuick('race', 'cat'); }); await page.waitForTimeout(600); await shot(page, 'course-rapide');
  const C = await page.evaluate(() => {
    const G = NASDES.Game, m = G.root.meta, o = {}, txt0 = () => document.querySelector('#quick .qmdl span').cloneNode(true), nom = (e) => { if (!e) return ''; e.querySelectorAll('.cpt').forEach((x) => x.remove()); return e.textContent.trim(); }, txt = () => nom(txt0());
    o.a = txt(); G.quickAct('mdl:1'); o.b = txt(); G.quickAct('mdl:1'); o.c = txt(); o.v = m.mdl.gt;
    Save.quick.last.tm = 2; G.renderQuick(); o.locked = !document.querySelector('#quick .qmdl .qsb') && txt() === MODELES.gt[Modeles.ofTeam('gt', 1)].name; Save.quick.last.tm = 0;
    G.quickAct('cat:kart'); o.kart = !!document.querySelector('#quick .qmdl.qmera') && !document.querySelector('#quick .qmdl:not(.qmera)');          /* karting : des sortes de kart (docs/SALLES.md), pas de modèles */ G.quickAct('cat:gt');
    G.hideQuick(); G.openPanel('paint', () => G.showQuick()); G.panelAct('g3.tab:car'); return o;
  });
  await page.waitForTimeout(600); await shot(page, 'garage');
  Object.assign(C, await page.evaluate(() => {
    const G = NASDES.Game, m = G.root.meta, o = {}, p = G.player;
    o.g = [p.kind, p.mdl]; G.panelAct('g3.car:hyper=2'); o.h = [p.kind, p.mdl, m.mdl.hyper]; o.cards = [...document.querySelectorAll('#panel .pcard[data-gs="car"]')].filter((e) => e.offsetHeight).length;
    const n = netPaintSan(JSON.parse(JSON.stringify(netPaint(G)))); o.net = JSON.stringify(n.mdl); o.bad = JSON.stringify(netPaintSan(Object.assign({}, n, { mdl: { gt: 1e9, rx: -4, hyper: '1', constructor: 2 } })).mdl);
    const c = G.cars[3], k = c.kind; c.kind = 'hyper'; netApplyPaint(c, n, 'Essai'); o.netCar = c.mdl; c.kind = k; return o;
  }));
  await page.waitForTimeout(600); await shot(page, 'garage-hyper');
  C.saved = await page.evaluate((k) => { const G = NASDES.Game; G.closePanel(); G.persist(); Save.flush && Save.flush(); return JSON.stringify((JSON.parse(localStorage.getItem(k)).meta || {}).mdl); }, KEY);
  console.log('  ' + JSON.stringify(C));
  if (C.a !== 'Rheinau Habicht' || C.b !== 'Redstone Bison' || C.c !== 'Morvane Tempête' || C.v !== 0 || !C.locked || !C.kart) fail('course rapide');
  if (C.g + '' !== 'gt,0' || C.h + '' !== 'hyper,2,2' || C.cards < 4) fail('garage');
  if (C.net !== '{"hyper":2}' || C.bad !== '{}' || C.netCar !== 2) fail('en ligne'); if (!/"hyper":2/.test(C.saved || '')) fail('sauvegarde : ' + C.saved);
  if (errs.length) fail('erreurs : ' + errs.slice(0, 3)); await ctx.close();

  console.log('D. Conduite');
  const P = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage: storage() }), res = [];
  for (const one of [false, true]) {
    res.push(await P.page.evaluate((one) => {
      if (one) for (const k in MODELES) MODELES[k].length = 1;
      Fiche.apply = () => {}; const G = NASDES.Game, AI = NASDES.AI, out = []; G.raceDiscId = 'gt'; G.trackOverride = 'road'; G.startRace(7); G.race.laps = 2;
      AI.make(G.player, G.rng, 0, false); G.player.ctrl = G.playerCtrl = (c, d) => { if (!c.ai) AI.make(c, G.rng, 0, false); return AI.control(c, d, G); };
      for (let i = 0; i < 40 * 60; i++) { G.update(1 / 60); if (i % 300 === 0) out.push(G.cars.filter((c) => !c.absent).map((c) => (c.dist || 0).toFixed(3)).join(',')); }
      return { m: new Set(G.cars.filter((c) => !c.absent).map((c) => c.mdl)).size, p: out.join('/') };
    }, one));
    if (!one) await shot(P.page, 'course');
  }
  if (P.errs.length) fail('course : ' + P.errs.slice(0, 3)); await P.ctx.close();
  console.log('  modèles en piste : ' + res.map((r) => r.m)); if (res[0].m !== 4 || res[1].m !== 1) fail('grille'); if (res[0].p !== res[1].p) fail('la course change avec les modèles');
  if (new Set(res[0].p.split('/')).size < 4) fail('voitures immobiles');
  await br.close(); L.close(); console.log(fails.length ? fails.length + ' ÉCHEC(S)' : 'TOUT EST BON'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

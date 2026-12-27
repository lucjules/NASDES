#!/usr/bin/env node
'use strict';
/* Audit 8 (lot F, § 2.12) · des tribunes variées. Pour chaque circuit (avec la première catégorie qui y court), le décor est construit
   au niveau de détail choisi, puis :
   A. Catalogue : le type de chaque zone de tribunes (Tribunes.plan, js/04h-tribunes.js) et les ajouts du lieu (passerelle, tour de
      chronométrage, club au-dessus des stands, fête foraine…). On veut les 10 types du § 2.12 présents sur l'ensemble des circuits,
      choisis selon le genre du lieu (règles plus bas), et au moins deux types sur un circuit qui a au moins deux zones (sauf les
      arènes et les karts, aux zones trop petites).
   B. Emprise : aucun triangle des tribunes à moins de 4 m du bord d'une piste (la passerelle passe au-dessus : son tablier à plus de
      6 m), ni dans le complexe des stands (sauf le club, posé sur son toit), ni sous le sol (au-dessous de −0,5 m).
   C. Coût : triangles du décor (tout le monde construit) et temps de construction, comparés à --base=fichier.json (une mesure du même
      banc sur la version d'avant, écrite par --json).
   Usage : node tools/audit/tribunes.js [--quality=1..7 (7 : Hyper Max, par défaut)] [--tracks=road,short] [--shots=dossier
           (une vue de chaque type)] [--json=fichier] [--base=fichier] [--root=chemin du jeu] */
const path = require('path'), fs = require('fs');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const root = path.resolve(arg('root', path.join(__dirname, '../..'))), L = require(path.join(root, 'tools/harness/lib.js'));
const QA = +arg('quality', 7), only = arg('tracks', '').split(',').filter(Boolean), shots = arg('shots', ''), JS = arg('json', ''), BASE = arg('base', '');
const TYPES = ['couverte', 'beton', 'tubes', 'virage', 'talus', 'etages', 'fer', 'facades', 'club', 'foire'];
const MIN_Q = { club: 3 };          // l'étage vitré des stands, et son club, n'existent qu'à partir de la qualité 3 (Moyen)
const NAMES = { couverte: 'tribune principale couverte (loges, tour, passerelle)', beton: 'gradins en béton à ciel ouvert', tubes: 'tribune temporaire en tubes',
  virage: 'tribune en virage, incurvée', talus: 'talus d\'herbe (parasols, camping-cars)', etages: 'tribune à deux étages, écran géant', fer: 'fer à cheval de stade',
  facades: 'façades et balcons d\'immeubles', club: 'club au-dessus des stands, terrasses', foire: 'grande roue et fête foraine' };
(async () => {
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const br = await L.browser();
  const { page, errs, ctx } = await L.open(br, 'fixedres=1&seed=3&menu=0', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: QA, qv: 4 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) }, viewport: { width: 1280, height: 720 }, timeout: 120000 });
  const list = await page.evaluate(() => { const out = []; for (const id of TRACK_ORDER) { const d = DISCIPLINES.find((q) => (q.tracks || []).includes(id)); if (d) out.push([d.id, id]); } return out; });
  const res = {}, shotDone = new Set();
  for (const [disc, track] of list) {
    if (only.length && !only.includes(track)) continue;
    const r = await page.evaluate(([disc, track]) => {
      const G = NASDES.Game, has = typeof Tribunes !== 'undefined';
      if (has) Tribunes.debug = true;
      G.raceDiscId = disc; G.trackOverride = track; Epoques.sync(G); G.curDisc = Epoques.disc(DISC[disc]); PitLayout.want = { disc: G.curDisc.id, n: Rules.fieldSize(G, track) };          // comme startRace, sans refaire les voitures (la moitié du temps)
      G.trackId = null; const t0 = performance.now(); G.setTrack(track); const ms = performance.now() - t0;
      let tris = 0, inst = 0, meshes = 0;
      G.envGroup.traverse((o) => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; meshes++; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; if (o.isInstancedMesh) inst += n * o.count; else tris += n; });
      const out = { disc, track, name: Track.def.name ? T(Track.def.name) : track, ms: Math.round(ms), tris: Math.round(tris), inst: Math.round(inst), meshes, zones: (Track.stands || []).length };
      if (!has || !Tribunes.last) return out;
      const P = Tribunes.last, D = Tribunes.dbg || { pos: [], tag: [] };
      out.plan = P.zones.map((z) => [Math.round(z.a), Math.round(z.b), z.t, z.type]); out.extras = P.extras.slice(); out.genre = P.genre; out.standTris = Math.round(D.pos.length / 9);
      /* emprise : sommets des tribunes (et des ajouts), projetés sur la piste */
      const pz = typeof pitFootprint === 'function' ? pitFootprint() : null, q = {}, vu = new Map(), bad = { road: 0, pit: 0, under: 0, deck: 0 }, ex = { road: null, pit: null, under: null, deck: null };
      for (let t = 0; t < D.pos.length; t += 9) {
        const tag = D.tag[t / 9];
        for (let k = 0; k < 9; k += 3) {
          const x = D.pos[t + k], y = D.pos[t + k + 1], z = D.pos[t + k + 2];
          if (y < -0.5 && tag !== 'club') { bad.under++; ex.under = ex.under || [tag, +x.toFixed(1), +y.toFixed(1), +z.toFixed(1)]; }
          const cle = x + ' ' + z; let u = vu.get(cle); if (!u) { Track.project(x, z, q); vu.set(cle, u = { s: q.s, lat: q.lat }); } const d = Math.abs(u.lat) - Track.HW;          // un sommet sert à plusieurs triangles : projeté une fois
          if (tag === 'pont') { if (d < 0 && y < 6) { bad.deck++; ex.deck = ex.deck || [+u.s.toFixed(0), +u.lat.toFixed(1), +y.toFixed(1)]; } continue; }
          if (d < 4) { bad.road++; ex.road = ex.road || [tag, +u.s.toFixed(0), +u.lat.toFixed(1), +y.toFixed(1)]; }
          if (pz && tag !== 'club' && pz(x, z)) { bad.pit++; ex.pit = ex.pit || [tag, +u.s.toFixed(0), +u.lat.toFixed(1)]; }
        }
      }
      out.bad = bad; out.ex = ex;
      return out;
    }, [disc, track]);
    res[track] = r;
    const types = r.plan ? [...new Set(r.plan.map((z) => z[3]).concat(r.extras || []))] : [];
    const nb = r.bad ? r.bad.road + r.bad.pit + r.bad.under + r.bad.deck : 0;
    console.log((nb ? 'ÉCHEC ' : 'ok    ') + track.padEnd(11) + String(r.genre || '').padEnd(9) + (r.tris + ' tri.').padStart(12) + (r.inst ? ' + ' + r.inst + ' inst.' : '') + (' ' + r.ms + ' ms').padStart(8)
      + (r.standTris != null ? (' · tribunes ' + r.standTris + ' tri.').padEnd(24) : '') + ' ' + (r.plan ? r.plan.map((z) => z[3] + '(' + z[2] + ')').join(' ') + (r.extras && r.extras.length ? ' + ' + r.extras.join(' + ') : '') : (r.zones + ' zone(s)'))
      + (nb ? '  ' + JSON.stringify(r.bad) + ' ' + JSON.stringify(r.ex) : ''));
    /* une vue de chaque type, la première fois qu'il apparaît (depuis la piste, puis de plus haut) */
    if (shots && r.plan) for (const ty of types) {
      if (shotDone.has(ty)) continue; shotDone.add(ty);
      const views = await page.evaluate((ty) => Tribunes.views(ty), ty);
      for (let v = 0; v < views.length; v++) {
        /* rendu avec la caméra du banc et lecture de l'image dans la même tâche (la boucle du jeu redessine ensuite avec sa caméra, et l'interface est par-dessus) */
        const url = await page.evaluate((V) => { const G = NASDES.Game, c = G.camera, o = c.position.clone(), q = c.quaternion.clone(); c.position.set(V.p[0], V.p[1], V.p[2]); c.lookAt(V.l[0], V.l[1], V.l[2]); c.updateMatrixWorld();
          window.__image = true; G.renderer.render(G.scene, c); const u = G.renderer.domElement.toDataURL('image/jpeg', 0.85); window.__image = false; c.position.copy(o); c.quaternion.copy(q); return u; }, views[v]);
        fs.writeFileSync(path.join(shots, ty + '-' + track + '-' + (v + 1) + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
      }
    }
  }
  /* A. catalogue */
  const ks = Object.keys(res), withPlan = ks.filter((k) => res[k].plan);
  let fails = 0;
  if (withPlan.length) {
    console.log('\nA. Catalogue');
    const seen = {}; for (const k of withPlan) for (const ty of new Set(res[k].plan.map((z) => z[3]).concat(res[k].extras || []))) (seen[ty] = seen[ty] || []).push(k);
    for (const ty of TYPES) { const ok = !!seen[ty], opt = only.length || +QA < (MIN_Q[ty] || 0); if (!ok && !opt) fails++; console.log((ok ? 'ok    ' : (opt ? '·     ' : 'ÉCHEC ')) + (TYPES.indexOf(ty) + 1 + '. ' + NAMES[ty]).padEnd(58) + (ok ? seen[ty].length + ' circuit(s) : ' + seen[ty].slice(0, 8).join(', ') + (seen[ty].length > 8 ? '…' : '') : 'aucun')); }
    let mono = 0; for (const k of withPlan) { const r = res[k], n = new Set(r.plan.map((z) => z[3]).concat(r.extras || [])).size; if (r.plan.length >= 2 && n < 2 && !['arene', 'kart'].includes(r.genre)) { mono++; console.log('ÉCHEC ' + k + ' : ' + r.plan.length + ' zones, un seul type'); } }
    fails += mono;
    /* règles par genre de lieu (§ 2.12 : « selon le genre du lieu ») */
    const RULE = { rue: ['tubes', 'facades'], ovale: ['fer'], speedway: ['etages', 'virage'], routier: ['couverte', 'etages', 'virage'], campagne: ['couverte', 'talus'], terre: ['beton', 'tubes', 'fer'], foire: ['foire'], kart: ['beton', 'talus', 'tubes'], rx: ['talus', 'tubes'] };
    for (const k of withPlan) { const r = res[k], need = RULE[r.genre]; if (!need) continue; const have = new Set(r.plan.map((z) => z[3]).concat(r.extras || [])); if (!need.some((t) => have.has(t))) { fails++; console.log('ÉCHEC ' + k + ' (' + r.genre + ') : aucun de ' + need.join(', ')); } }
    /* B. emprise */
    const B = withPlan.filter((k) => { const b = res[k].bad; return b && b.road + b.pit + b.under + b.deck; });
    console.log('\nB. Emprise : ' + (B.length ? B.length + ' circuit(s) en défaut : ' + B.join(', ') : 'rien sur ni près de la piste, rien dans les stands, rien sous le sol, passerelles à plus de 6 m'));
    fails += B.length;
  }
  /* C. coût */
  const sum = (f) => ks.reduce((a, k) => a + f(res[k]), 0);
  console.log('\nC. Coût (' + ks.length + ' circuits, qualité ' + QA + ') : ' + sum((r) => r.tris) + ' triangles de décor, ' + sum((r) => r.inst) + ' en instances, ' + sum((r) => r.meshes) + ' maillages, construction ' + sum((r) => r.ms) + ' ms');
  if (BASE && fs.existsSync(BASE)) {
    const b = JSON.parse(fs.readFileSync(BASE, 'utf8')), cm = ks.filter((k) => b[k]);
    const dt = (f) => cm.reduce((a, k) => a + f(res[k]) - f(b[k]), 0), base = (f) => cm.reduce((a, k) => a + f(b[k]), 0);
    console.log('   par rapport à ' + path.basename(BASE) + ' : triangles ' + (dt((r) => r.tris) >= 0 ? '+' : '') + dt((r) => r.tris) + ' (' + (100 * dt((r) => r.tris) / base((r) => r.tris)).toFixed(1) + ' %), instances '
      + (dt((r) => r.inst) >= 0 ? '+' : '') + dt((r) => r.inst) + ', maillages ' + (dt((r) => r.meshes) >= 0 ? '+' : '') + dt((r) => r.meshes) + ', construction ' + (dt((r) => r.ms) >= 0 ? '+' : '') + dt((r) => r.ms) + ' ms (' + (100 * dt((r) => r.ms) / base((r) => r.ms)).toFixed(1) + ' %)');
    let worst = null; for (const k of cm) { const d = res[k].tris - b[k].tris; if (!worst || d > worst[1]) worst = [k, d, b[k].tris]; }
    if (worst) console.log('   plus forte hausse : ' + worst[0] + ' +' + worst[1] + ' triangles (' + (100 * worst[1] / worst[2]).toFixed(1) + ' %)');
  }
  if (JS) fs.writeFileSync(JS, JSON.stringify(res));
  if (errs.length) { fails++; console.log('erreurs de page', errs.slice(0, 3)); }
  console.log(fails ? '\n' + fails + ' ÉCHEC(S)' : '\nTOUT PASSE');
  await ctx.close(); await br.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

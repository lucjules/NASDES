#!/usr/bin/env node
'use strict';
/* Banc du public et des stands (docs/PUBLIC-ET-STANDS.md), dans plusieurs catégories :
   A. public : construit sans décalage (un nombre propre par spectateur), remplissage de la catégorie, ola avant le départ, foule debout au départ,
      calme ensuite, réaction à un gros choc et à un dépassement du joueur, tribunes en fête à l'arrivée, parapluies seulement sous la pluie ;
   B. stands : du monde dans chaque type de stands, à sa place (derrière le muret ou dans le garage ; les postes de chronométrage au ras du
      muret, hors du passage des voitures), humeurs (appel, joie, fête, tristesse) ; après l'arrêt l'équipe regagne le muret puis disparaît ;
   C. même course avec et sans public animé (même graine, mêmes places) ; aucune erreur de la page.
   --mesure : temps de calcul par image de Foule.update et Garages.update. --out=dossier : vues de près.
   Usage : node tools/harness/public.js [--cas=gp:road,...] [--levels=4,6] [--mesure] [--out=dossier]. Code de sortie 1 au moindre défaut. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x === '--' + k || x.startsWith('--' + k + '=')); return a ? (a.includes('=') ? a.split('=').slice(1).join('=') : '1') : d; };
const CAS = arg('cas', 'gp:road,stock:short,kart:kart1,rx:rx1,fe:urbain').split(','), LEVELS = arg('levels', '4,6').split(',').map(Number), MES = arg('mesure', '') === '1', OUT = arg('out', '');
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'OK     ' : 'ÉCHEC  ') + t); };
async function un(br, cas, lv) {
  const [disc, track] = cas.split(':'), n = cas + ' niveau ' + lv;
  const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: lv, qv: 4, weather: 0, laps: 0 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) }, viewport: OUT ? { width: 960, height: 540 } : { width: 192, height: 108 }, timeout: 180000 });
  const r = await page.evaluate(([disc, track, vues]) => {
    const G = Game, o = { vues: {} }, U = CROWD_U, up = (n) => { for (let i = 0; i < n; i++) G.update(1 / 60); }; running = false;
    const cam = (s, lat, y, s2, lat2, y2) => { const c = G.camera, a = Track.frame(s, {}), b = Track.frame(s2, {}); c.position.set(a.x + a.lx * lat, y, a.z + a.lz * lat); c.up.set(0, 1, 0); c.lookAt(b.x + b.lx * lat2, y2, b.z + b.lz * lat2); c.fov = 55; c.updateProjectionMatrix(); c.updateMatrixWorld(); };
    const vue = (nom, ...a) => { if (!vues) return; cam(...a); G.render(); o.vues[nom] = G.renderer.domElement.toDataURL('image/jpeg', 0.9); };
    const pres = () => { cam(PT.stall0 + PT.gap * 2, PT.laneIn + 1, 3, PT.stall0 + PT.gap * 3, PT.eqIn, 1); };
    G.raceDiscId = disc; G.trackOverride = track; G.startRace(3); const PT = CFG.pit, z = Track.stands[0], zs = (z[0] + z[1]) / 2;
    AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, d) => { if (!c.ai) AI.make(c, G.rng, c.pj.lat, false); return AI.control(c, d, G); };
    let fp = null, f3 = 0; G.envGroup.traverse((m) => { if (m.name === 'foulePlate') fp = m; if (m.name === 'foule3D') m.children.forEach((c) => { f3 += c.count; }); });
    o.plats = fp ? fp.geometry.attributes.position.count / 18 : 0; o.rnd = Tribunes.rnd.length; o.f3 = f3; o.fill = U.uFill.value; o.want = Foule.FILL[disc];
    /* un même spectateur ne s'étale pas : tous ses sommets à moins de 1,5 m de sa place */
    o.large = 0; if (fp) { const P = fp.geometry.attributes.position, A = fp.geometry.attributes.aC; for (let i = 0; i < P.count; i++) o.large = Math.max(o.large, Math.hypot(P.getX(i) - A.getZ(i), P.getZ(i) - A.getW(i))); }
    /* avant le départ : la ola */
    o.ola = 0; G.race.state = 'grid'; for (let i = 0; i < 300; i++) { Foule.update(G, 1 / 60); o.ola = Math.max(o.ola, U.uOla.value.w); if (i === 200) vue('ola', zs - 25, -Track.HW + 1, 3, zs, Track.standLat - 6, 6); }
    G.race.state = 'grid';
    let g = 0; while ((G.race.state !== 'green' || G.race.flag === 'yellow') && g++ < 9000) up(1); o.vert = G.race.state === 'green'; up(90); o.depart = U.uCheer.value; up(60 * 14); o.calme = U.uCheer.value; o.chaud = U.uHot.value[0].w;
    const p = G.player, e0 = Foule.stat.evt; Foule.choc(G, p, 25); Foule.update(G, 1 / 60); o.choc = Foule.stat.evt > e0 && U.uHot.value[3].w > 0.6;
    /* les stands */
    const Mp = new THREE.Matrix4(), pj = {}, G0 = Fig.RANGES.garage[0]; o.gens = Garages.people; o.mauvais = 0; pres();
    for (let i = 0; i < 90; i++) { G.pitlifeStep(1 / 60); if (i % 30) continue; for (let k = 0; k < o.gens; k++) { Fig.at(G0 + k, Mp); const e = Mp.elements; Track.project(e[12], e[14], pj); if (!(pj.lat > PT.eqIn + 0.2 || (pj.lat > PT.laneIn - 0.4 && pj.lat < PT.laneIn + 1)) || e[13] < 0.1 || e[13] > 2.6) o.mauvais++; } }
    o.kind = PT.kind; const k0 = Math.floor((PT.count - 1) / 2), poste = k0 - (k0 & 1), sp = PT.stall0 + (poste + 0.5) * PT.gap;
    vue('poste', sp + 3.4, PT.laneIn + 3.6, 2.1, sp - 0.4, PT.laneIn, 1.2); vue('stands', PT.stall0 + k0 * PT.gap - 5, PT.laneIn + 2, 2.2, PT.stall0 + k0 * PT.gap + 3, PT.eqIn + 1, 1);
    const mood = () => { for (let i = 0; i < 3; i++) { pres(); G.pitlifeStep(1 / 60); } return (Garages.moods[p.pitStall] || {}).k; };
    if (!PT.pool && p.pitStall != null) {
      const s0 = p.pj.s, pit = p.pit, m = Garages.moods; pres(); G.pitlifeStep(1 / 60); m[p.pitStall].until = 0; m[p.pitStall].k = '';
      p.pj.s = Track.wrap(PT.stall0 + p.pitStall * PT.gap - 90); p.pit = { stage: 'in' }; o.appel = mood(); p.pit = pit; p.pj.s = s0;
      const rk = p.rank; p.rank = 1; p.finished = true; o.fete = mood(); p.finished = false; p.rank = rk; m[p.pitStall].until = 0;
      p.out = true; o.triste = mood(); p.out = false; o.normal = mood();
    }
    /* un arrêt : l'équipe sort, sert, regagne le muret, puis disparaît */
    const st = p.pitStall != null ? p.pitStall : 0, F0 = Fig.RANGES.pit[0] + st * 8, seen = () => { let n = 0; for (let j = 0; j < 8; j++) { Fig.at(F0 + j, Mp); if (Math.abs(Mp.elements[0]) + Math.abs(Mp.elements[2]) > 0.01) n++; } return n; };
    const fr = Track.frame(Pit.stallS(st), {}), keep = [p.x, p.z, p.th]; p.x = fr.x + fr.lx * PT.stallLat; p.z = fr.z + fr.lz * PT.stallLat; p.th = fr.th;
    PitCrew.show(st, p, 1.2); o.sert = seen(); PitCrew.leave(st, p); [p.x, p.z, p.th] = keep; PitCrew.step(0.9); PitCrew.flush(); o.repart = seen(); const sx = Pit.stallS(st); vue('depart', sx + 7, PT.laneIn + 1, 2.4, sx, PT.boxIn + 3, 0.8); for (let i = 0; i < 480; i++) PitCrew.step(1 / 60); o.range = seen();
    /* arrivée, pluie */
    let um = null; G.envGroup.traverse((m) => { if (m.isInstancedMesh && m.material && m.geometry.attributes.aR && m.geometry.attributes.position.count === 24) um = m; }); o.um = !!um; o.sec = um ? um.visible : false;
    const rain = Weather.rain, stt = G.race.state; Weather.rain = 0.9; for (let i = 0; i < 300; i++) Foule.update(G, 1 / 60); o.pluie = um ? um.visible : true; vue('pluie', zs - 12, Track.wallLat + 1, 5, zs, Track.standLat - 8, 5); Weather.rain = rain;
    G.race.state = 'finished'; for (let i = 0; i < 240; i++) Foule.update(G, 1 / 60); o.arrivee = U.uCheer.value; vue('arrivee', zs - 14, Track.wallLat + 1, 5, zs, Track.standLat - 8, 5); G.race.state = stt;
    let t = performance.now(); for (let i = 0; i < 2000; i++) Foule.update(G, 1 / 60); o.tF = (performance.now() - t) / 2000; pres(); t = performance.now(); for (let i = 0; i < 600; i++) Garages.update(G, 1 / 60); o.tG = (performance.now() - t) / 600;
    return o;
  }, [disc, track, !!OUT]);
  for (const k in r.vues) fs.writeFileSync(path.join(OUT, disc + '-' + track + '-n' + lv + '-' + k + '.jpg'), Buffer.from(r.vues[k].split(',')[1], 'base64'));
  if (lv <= 4) ok(r.plats > 100 && r.plats === r.rnd && r.large < 1.5, 'A. ' + n + ' : ' + r.plats + ' spectateurs, un nombre propre chacun, aucun étalé (' + r.large.toFixed(2) + ' m)'); else ok(r.f3 > 100, 'A. ' + n + ' : ' + r.f3 + ' spectateurs en 3D');
  ok(r.fill === r.want, 'A. ' + n + ' : tribunes remplies à ' + Math.round(r.fill * 100) + ' %');
  ok(r.ola > 1, 'A. ' + n + ' : ola avant le départ'); ok(r.vert && r.depart > 0.6 && r.calme < 0.45, 'A. ' + n + ' : debout au départ (' + r.depart.toFixed(2) + '), calme ensuite (' + r.calme.toFixed(2) + ')');
  ok(r.chaud > 0.3 && r.choc, 'A. ' + n + ' : se lève au passage du joueur et pour un gros choc'); ok(r.arrivee > 0.9, 'A. ' + n + ' : en fête à l\'arrivée (' + r.arrivee.toFixed(2) + ')');
  ok(!r.sec && r.pluie, 'A. ' + n + ' : parapluies ' + (r.um ? 'fermés au sec, ouverts sous la pluie' : 'inutiles (tribunes couvertes)'));
  ok(r.gens > 0 && !r.mauvais, 'B. ' + n + ' (' + r.kind + ') : ' + r.gens + ' personnes aux stands, ' + r.mauvais + ' mal placée(s)');
  if (r.appel !== undefined) ok(r.appel === 'appel' && r.fete === 'fete' && r.triste === 'triste' && r.normal === '', 'B. ' + n + ' : humeurs ' + [r.appel, r.fete, r.triste].join(', ') + ', puis retour au calme');
  ok(r.sert > 0 && r.repart > 0 && r.range === 0, 'B. ' + n + ' : arrêt à ' + r.sert + ', ' + r.repart + ' regagnent le muret, puis plus personne');
  if (MES) console.log('       ' + n + ' : public ' + (r.tF * 1000).toFixed(0) + ' µs par image, équipes ' + (r.tG * 1000).toFixed(0) + ' µs');
  ok(!errs.length, 'C. ' + n + ' : aucune erreur ' + errs.slice(0, 2).join(' | ')); await ctx.close();
}
async function pareil(br) {
  const { ctx, page } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 4, qv: 4, weather: 0 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) }, viewport: { width: 192, height: 108 } });
  const r = await page.evaluate(() => { running = false; const G = Game, run = () => { G.raceDiscId = 'gt'; G.trackOverride = 'road'; G.startRace(7); for (let i = 0; i < 60 * 25; i++) G.update(1 / 60); return G.cars.map((c) => c.x.toFixed(4) + ',' + c.z.toFixed(4)).join(';'); };
    run(); const a = run(), u = Foule.update, g = Garages.update; Foule.update = () => {}; Garages.update = () => {}; const b = run(); Foule.update = u; Garages.update = g; return a === b; });
  ok(r, 'C. la course est la même avec et sans public animé'); await ctx.close();
}
(async () => {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const br = await L.browser(), jobs = []; for (const c of CAS) for (const lv of LEVELS) jobs.push(() => un(br, c, lv)); jobs.push(() => pareil(br));
  await Promise.all([0, 1].map(async () => { while (jobs.length) await jobs.shift()(); }));          // deux pages à la fois : à trois, avec deux autres bancs sur la machine, une page mettait plus de 90 s à s'ouvrir
  await br.close(); L.close(); console.log(bad ? bad + ' défaut(s)' : 'Tout est bon'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

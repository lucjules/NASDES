#!/usr/bin/env node
'use strict';
/* Banc des versions de circuits (docs/VERSIONS.md) : miroir, à l'envers, à l'envers et en miroir.
   1. chaque circuit du jeu relu à l'envers est bien la même route (place, hauteur, dévers, longueur) ; les ovales identiques dans les deux sens sont ceux de la fiche
   2. choix, cadenas, victoire qui ouvre le miroir, sauvegarde relue, version remplacée par l'originale tant qu'elle est fermée
   2 bis. tracés (petit, grand, avec ou sans chicane) : chacun se referme à la longueur écrite, se relit à l'envers, se choisit et se garde ; liste des circuits sans tracé comme dans la fiche
   2 ter. surfaces : chaque sol de chaque circuit, adhérence et temps prévu, choix gardé, aucune sous un toit
   3. en course : image retournée, commandes et textes du bon côté, rien de retourné au menu ; course à l'envers finie là où le départ est piégé (bosse, salle, pont, stands)
   Usage : node tools/harness/versions.js */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
(async () => {
  const br = await L.browser(); let bad = 0; const dit = (ok, s) => { if (!ok) bad++; console.log((ok ? 'OK     ' : 'ÉCHEC  ') + s); };
  const { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=1');
  /* 1 */
  const g = await page.evaluate(() => {
    const out = []; for (const id of Object.keys(TRACKS)) {
      const N = 120, A = {}, P = []; Track.configure(TRACKS[id]); const T0 = Track.total; for (let i = 0; i < N; i++) { const s = i * T0 / N; Track.frame(s, A); P.push([A.x, A.z, Track.elevAt(s), A.bank || 0]); }
      Track.configure(TRACKS[id + '_inv']); let m = 0, e = 0; for (let i = 0; i < N; i++) { const s = Track.wrap(Track.total - i * T0 / N), q = P[i], w = Versions.pt(q[0], q[1]); Track.frame(s, A); m = Math.max(m, Math.hypot(A.x - w[0], A.z - w[1])); e = Math.max(e, Math.abs(Track.elevAt(s) - q[2]), 10 * Math.abs((A.bank || 0) - q[3])); }
      out.push({ id, m, e, l: Math.abs(Track.total - T0), sym: Versions.pareil(id), nom: TRACKS[id + '_inv'].name });
    } return out;
  });
  const faux = g.filter((q) => q.m > 3 || q.e > 0.5 || q.l > 0.5); dit(g.length >= 87 && !faux.length, g.length + ' circuits relus à l\'envers' + faux.map((q) => ' · ' + q.id + ' ' + q.m.toFixed(1) + ' m, hauteur ' + q.e.toFixed(2)).join(''));
  const fiche = fs.readFileSync(path.join(__dirname, '../../docs/VERSIONS.md'), 'utf8').match(/Ovales identiques[^`]*`([^`]+)`/), sym = g.filter((q) => q.sym).map((q) => q.id).sort().join(' ');
  dit(fiche && fiche[1].split(/\s+/).sort().join(' ') === sym, 'ovales identiques dans les deux sens, comme dans la fiche : ' + sym);
  /* 2 */
  const c = await page.evaluate(() => {
    const G = Game, o = {}, ids = (t) => Versions.list(t).map((q) => q.id + (q.locked ? '*' : '')).join(' '); G.root.meta.mir = {};
    o.avant = ids('road'); o.ovale = ids('short'); o.cle = [Versions.key({ track: 'road', ver: 'mir' }), Versions.key({ track: 'road', ver: 'inv' }), Versions.key({ track: 'road' }), Versions.key({ track: 'road', ver: 'zz' })].join(' ');
    o.gagne = [Versions.victoire(TRACKS.road_inv), Versions.victoire('road'), Versions.victoire('short')].join(' '); o.apres = ids('road'); o.cle2 = Versions.key({ track: 'road', ver: 'invmir' });
    G.persist(); const lu = Save.load(); o.relu = !!(lu && lu.meta && lu.meta.mir && lu.meta.mir.road); o.reglage = Save.sanQCfg(Object.assign({}, Save.QUICK_DEF, { track: 'road', ver: 'invmir' })).ver; o.faux = Save.sanQCfg(Object.assign({}, Save.QUICK_DEF, { track: 'road', ver: '<b>' })).ver || '';
    o.liste = Object.keys(TRACKS).some((k) => /_(inv|mir)/.test(k)); return o;
  });
  dit(c.avant === ' inv mir* invmir*' && c.ovale === ' inv', 'miroir fermé avant une victoire : [' + c.avant + '] ovale : [' + c.ovale + ']');
  dit(c.cle === 'road road_inv road road', 'version fermée ou inconnue : circuit d\'origine (' + c.cle + ')');
  dit(c.gagne === 'true false false' && c.apres === ' inv mir invmir' && c.cle2 === 'road_invmir', 'une victoire ouvre le miroir, une seule fois (' + c.gagne + ')');
  dit(c.relu && c.reglage === 'invmir' && !c.faux && !c.liste, 'sauvegarde relue, réglage gardé, aucune liste de circuits allongée');
  /* 2 bis */
  const t = await page.evaluate(() => {
    const faux = []; let n = 0; const sans = Object.keys(TRACKS).filter((id) => !TRACES[id]).sort().join(' ');
    for (const lieu in TRACES) for (const k in TRACES[lieu].v) for (const fin of ['', '_inv']) {
      const id = lieu + '_' + k + fin, d = TRACKS[id], A = {}, B = {}; if (!fin) n++; if (!d) { faux.push(id + ' absent'); continue; }
      Track.configure(d); const T0 = Track.total; Track.frame(0, A); Track.frame(T0 - 0.01, B); const ec = Math.hypot(A.x - B.x, A.z - B.z), dl = Math.abs(T0 - TRACES[lieu].v[k].m); let saut = 0;
      for (let s = 0; s < T0; s += 4) saut = Math.max(saut, Math.abs(Track.elevAt(s + 4) - Track.elevAt(s)));
      if (ec > 1 || dl > T0 * 0.015 || saut > 1.6 || Track.lieuId !== lieu) faux.push(id + ' écart ' + ec.toFixed(1) + ' longueur ' + dl.toFixed(1) + ' marche ' + saut.toFixed(2));
    }
    const q = Object.assign({}, Save.QUICK_DEF, { track: 'road', trace: 'chic', ver: 'inv' }), lu = Save.sanQCfg(q);
    return { n, faux, sans, cle: [Versions.key(q), Versions.key({ track: 'road', trace: 'zz' }), Versions.key({ track: 'eight', trace: 'court' })].join(' '), lu: lu.trace + ' ' + lu.ver, mal: Save.sanQCfg(Object.assign({}, q, { trace: '<b>' })).trace || '', menu: Versions.traces('vallees').map((x) => x.id).join(' ') };
  });
  dit(t.n > 200 && !t.faux.length, t.n + ' tracés qui se referment, à l\'endroit et à l\'envers ' + t.faux.slice(0, 6).join(' · '));
  const f2 = fs.readFileSync(path.join(__dirname, '../../docs/VERSIONS.md'), 'utf8'), manque = t.sans.split(' ').filter((id) => !new RegExp('`[^`]*\\b' + id + '\\b[^`]*`').test(f2)); dit(!manque.length, 'circuits sans tracé, comme dans la fiche : ' + t.sans + (manque.length ? ' · pas écrits : ' + manque.join(' ') : ''));
  dit(t.cle === 'road_chic_inv road eight' && t.lu === 'chic inv' && !t.mal && t.menu === ' court long chic droit', 'tracé choisi, gardé, ou remplacé par l\'original (' + t.cle + ' / ' + t.lu + ' / ' + t.menu + ')');
  /* 2 ter */
  const u = await page.evaluate(() => {
    const faux = [], sans = []; let n = 0; for (const id of Object.keys(TRACKS)) { const L = Versions.surfaces(id).slice(1); if (!L.length) { sans.push(id); continue; }
      for (const k of L) { const d = TRACKS[id + '_' + k.id]; n++; if (!d || d.surf !== k.id || d.lieuId !== id || d.mixed || !(d.lapEst > 0) || d.gripK !== SOLS[k.id].gripK || (TRACKS[id].surface == null && d.lapEst <= TRACKS[id].lapEst)) faux.push(id + '_' + k.id); } }
    const q = Object.assign({}, Save.QUICK_DEF(), { track: 'road', trace: 'chic', ver: 'inv', surf: 'boue' }), lu = Save.sanQCfg(q);
    Track.configure(TRACKS.road_neige); const s1 = Track.solAt(0, 0); Track.configure(TRACKS.road); return { n, faux, sans: sans.join(' '), cle: Versions.key(q) + ' ' + Versions.key({ track: 'halle', surf: 'neige' }) + ' ' + Versions.key({ track: 'road', surf: 'lave' }), lu: lu.surf, mal: Save.sanQCfg(Object.assign({}, q, { surf: 'constructor' })).surf || '', sol: !!s1 && s1.grip === 1 && Track.solAt(0, 0) === null };
  });
  dit(u.n > 400 && !u.faux.length, u.n + ' circuits sur un autre sol ' + u.faux.slice(0, 6).join(' ') + ' · aucun sur : ' + u.sans);
  dit(u.cle === 'road_chic_inv_boue halle road' && u.lu === 'boue' && !u.mal && u.sol, 'surface choisie, gardée, ou remplacée par celle d\'origine (' + u.cle + ')');
  /* 2 quater : médailles de chaque version, records gardés */
  const md = await page.evaluate(() => {
    const o = { faux: [], n: 0 }; for (const id of Object.keys(TRACKS)) for (const v of ['', ...Versions.traces(id, 'gt').map((x) => x.id).filter(Boolean)]) for (const s of ['', ...Versions.surfaces(id, 'gt').map((x) => x.id).filter(Boolean)]) { const t = Versions.key({ track: id, cat: 'gt', trace: v, surf: s }), g = [1, 2, 3, 4].map((m) => ttGoal(m, t, 'gt', 0)); o.n++; if (!(g[0] > g[1] && g[1] > g[2] && g[2] > g[3] && g[3] > 5) || [1, 2, 3, 4].some((m) => ttMedal(g[m - 1] - 0.001, t, 'gt', 0) !== m)) o.faux.push(t); }
    const T2 = Save.quick.tt; for (let i = 0; i < 60; i++) T2['gt:essai' + i] = { v: 2, t: 60, g: [1, 2, 3] }; Game.root.meta.medals['ta:gt_road_inv_boue'] = 4; Game.persist(); const r = Save.load(), q = (r && r.quick && r.quick.tt) || Save.quick.tt; o.plat = Save.load().meta.medals['ta:gt_road_inv_boue']; o.tt = Object.keys(q).filter((k) => /essai/.test(k)).length; for (const k of Object.keys(T2)) if (/essai/.test(k)) delete T2[k]; Game.persist(); return o;
  });
  dit(!md.faux.length && md.plat === 4 && md.tt === 60, md.n + ' versions avec bronze, argent, or et platine ; platine et 60 temps gardés (' + [md.plat, md.tt, md.faux.slice(0, 3)].join(' ') + ')');
  /* 3 */
  const m = await page.evaluate(() => {
    const G = Game, o = []; for (const id of ['road', 'road_mir', 'road_inv', 'road_invmir']) {
      G.raceDiscId = 'gt'; G.trackOverride = id; G.startRace(3); G.render && G.render(); G.race.state = 'green'; G.player.steer = 0; Input.state.steer = 1; for (let i = 0; i < 20; i++) { Input.state.steer = 1; G.playerCtrl(G.player, 1 / 60); } Input.state.steer = 0;
      o.push([id, document.body.classList.contains('miroir'), Miroir.s, Track.lieuId, Math.sign(G.player.steer)]);
    } G.setMode('quick'); return o;
  });
  dit(m.map((q) => +q[1] + '/' + q[2]).join(' ') === '0/1 1/-1 1/-1 0/1' && m.every((q) => q[3] === 'road' && q[4] && q[4] * q[2] === m[0][4]), 'image et volant retournés seulement en miroir et à l\'envers (' + m.map((q) => q[0] + ' ' + q[2] + ' ' + q[4]).join(', ') + ')');
  for (const [disc, id] of [['rx', 'rx5_inv'], ['kart', 'halle_inv'], ['gt', 'pont_inv'], ['truck', 'short_inv'], ['gt', 'vallees_court'], ['stock', 'short_long_inv'], ['gp', 'col_neige'], ['kart', 'kart1_boue']]) {
    const r = await page.evaluate(([disc, id]) => {
      if (!TRACKS[id] || !DISC[disc]) return null; const G = Game, a = (c, d) => { if (!c.ai) AI.make(c, G.rng, 0, false); return AI.control(c, d, G); }; G.raceDiscId = disc; G.trackOverride = id; G.startRace(1); G.race.laps = 1; AI.make(G.player, G.rng, 0, false); G.player.ctrl = a; G.playerCtrl = a;
      const n = G.cars.filter((c) => !c.out && !c.absent).length; let i = 0; for (; i < 300 * 60 && !G.player.finished; i++) G.update(1 / 60); return { fini: !!G.player.finished, n, hors: n - G.cars.filter((c) => !c.out && !c.absent).length, t: i / 60 | 0 };
    }, [disc, id]);
    dit(r && r.fini && r.hors <= 2, disc + ' ' + id + ' : ' + JSON.stringify(r));
  }
  dit(!errs.length, 'aucune erreur de page ' + errs.slice(0, 3).join(' | ')); console.log(bad ? bad + ' ÉCHEC(S)' : 'TOUT PASSE'); await br.close(); L.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

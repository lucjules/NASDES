#!/usr/bin/env node
'use strict';
/* Banc du caractère des pilotes (lot 4 de la refonte, Humeur dans js/10-ai.js).
   A. chaque pilote garde son caractère d'une course à l'autre, et le plateau en réunit au moins huit ;
   B. un vrai choc par l'arrière : la victime en veut au joueur, et s'en souvient à la course suivante (course rapide et carrière) ; la rancune
      passe par la sauvegarde, s'efface en quelques courses propres, et ne compte ni dans un défi ni dans une course abandonnée ;
   C. réactions, à deux en piste : fâché, un agressif attaque et ferme plus souvent la porte ; un prudent ne t'attaque plus et reste derrière ;
      repassé devant, le fâché est quitte ; aucun choc fort par l'arrière contre le joueur ;
   D. écran : un seul message par course, « ! » dans la tour, caractère dans le classement complet (capture avec --out=dossier).
   Usage : node tools/audit/caracteres.js [--out=dossier] */
const path = require('path'), fs = require('fs'), L = require('../harness/lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; }, out = arg('out', '');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + t); if (!c) bad++; };

function go([seed, mode]) {          // course lancée, joueur en pilote automatique
  const N = window.NASDES, G = N.Game; Save.quick.last.rules = 'simple'; if (mode !== 'career') { G.raceDiscId = 'gt'; G.trackOverride = 'road'; }
  G.player._autoOn = false; G.startRace(seed); N.AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, d) => N.AI.control(c, d, G);
}
function pair([seed]) {          // deux voitures seules sur la piste, drapeau vert
  window.__c.go([seed]); const N = window.NASDES, G = N.Game, R = G.race, p = G.player, b = G.cars.find((c) => c.ai && c !== p && !c.absent);
  for (const c of G.cars) if (c !== p && c !== b) c.gone = true;
  R.state = 'green'; R.flag = 'green'; R.t = 999; R.goTime = 0; R.greenTime = G.time - 100; R.rsT = 0; R.laps = 99; N.Diff.mist = 0; CatchUp.base = null; Object.assign(b.P, p.P);
  const at = (c, s, k) => { const f = N.Track.frame(N.Track.wrap(s), {}); c.place(N.Track.wrap(s), 0); c.prevS = c.pj.s; const v = c.P.vMax * k; c.vx = Math.sin(f.th) * v; c.vz = Math.cos(f.th) * v; };
  return { N, G, R, p, b, at };
}
/* suit : l'IA derrière un joueur un peu plus lent (temps passé à l'attaque) ; sinon l'IA devant un joueur un peu plus rapide (portes fermées) */
function duel([trait, angry, suit, seed]) {
  const { N, G, p, b, at } = window.__c.pair([seed]), T = N.Track, seul = Object.create(G, { cars: { value: [p] } });
  const sl = suit ? p : b, fa = suit ? b : p; if (suit) p.ctrl = (c, d) => N.AI.control(c, d, seul);
  p.ai.trait = null; p.ai.skill = b.ai.skill = 0.7; p.ai.aggr = 0.5; b.ai.trait = trait; b.ai.aggr = trait === 'agg' ? 0.75 : 0.4; b.ai.cool = p.ai.cool = 0;
  if (!suit) p.ai.cool = 1e9;
  const s0 = T.total * (0.1 + 0.2 * seed); at(sl, s0 + 14, 0.7); at(fa, s0, 0.7); b.ai.foe = p.id; b.ai.revenge = angry ? 1e5 : 0; b.ai.hotRv = false;
  b.ai.blockCool = 0; let att = 0, block = 0, was = 0, tail = 0, even = -1; const pi = G.processImpacts;
  G.processImpacts = function (d) { for (const ev of Impacts) if (ev.b) { const back = T.wrapDelta(ev.a.pj.s, ev.b.pj.s) < 0 ? ev.a : ev.b; if (back === b && ev.vn > tail) tail = ev.vn; } return pi.call(this, d); };
  for (let i = 0; i < 60 * 45; i++) {
    sl.ai.lapK = 0.95; fa.ai.lapK = 1; G.update(1 / 60); 
    if (angry && b.ai.revenge === 0 && even < 0) even = i / 60;
    if (suit && b.ai.mode === 'pass') att += 1 / 60;
    if (b.ai.block > was) block++; was = b.ai.block;
  }
  G.processImpacts = pi; return { att, block, tail, even };
}
/* le joueur emboutit la voiture de devant, puis la course est rangée comme à l'arrivée */
function ram([mode]) {
  const { G, p, b, at } = window.__c.pair([3]), T = NASDES.Track; b.ai.trait = 'agg'; const s = T.total * 0.02; at(b, s + 7, 0.45); at(p, s, 0.75); p.ctrl = (c) => { c.thr = 1; c.brk = 0; c.steer = 0; };
  for (let i = 0; i < 90; i++) G.update(1 / 60);
  return { id: b.id, foe: b.ai.foe, rev: b.ai.revenge, mem: b.ai.mem };
}
(async () => {
  const br = await L.browser(), { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3 }, meta: { tuto: 1 } }) } });
  await page.evaluate((s) => { window.__c = {}; for (const k in s) window.__c[k] = (0, eval)('(' + s[k] + ')'); }, { go: go.toString(), pair: pair.toString() });
  /* A */
  const A = await page.evaluate(() => { const G = NASDES.Game, see = () => G.cars.filter((c) => c.ai && c !== G.player && !c.absent).map((c) => c.name + ' ' + c.ai.trait + ' ' + c.ai.aggr.toFixed(3)).sort(); __c.go([11]); const a = see(); __c.go([12]); const b = see(); return { same: a.join() === b.join(), n: new Set(a.map((x) => x.split(' ').slice(-2)[0])).size, cars: a.length }; });
  ok(A.same && A.n >= 8, 'A. ' + A.cars + ' pilotes, ' + A.n + ' caractères, les mêmes à la course suivante');
  /* B */
  const h = await page.evaluate(ram, ['quick']);
  ok(h.foe === 0 && h.rev > 20 && h.mem >= 0.6, 'B. choc : la victime en veut au joueur ' + h.rev.toFixed(0) + ' s, reproche ' + h.mem.toFixed(1));
  const B = await page.evaluate((id) => {
    const G = NASDES.Game, c = () => G.cars[id], r = {};
    c().ai.mem = 4; __c.go([4]); r.quit = c().ai.mem;          // course abandonnée : rien n'est gardé
    c().ai.mem = 4; G.settle(); r.saved = Save.quick.mem && Save.quick.mem[id]; r.san = (Save.sanitize(JSON.parse(JSON.stringify(Save.quick))).mem || {})[id];
    __c.go([5]); r.next = Humeur.toYou(G, c()); r.rev = c().ai.revenge;
    G.special = { id: 'daily' }; Humeur.start(G); const S = JSON.stringify(Save.quick.mem); c().ai.mem = 9; Humeur.save(G); r.special = JSON.stringify(Save.quick.mem) === S; G.special = null;
    r.n = 0; for (; r.n < 20 && Save.quick.mem[id]; r.n++) { __c.go([6 + r.n]); G.settle(); }
    __c.go([40]); r.end = c().ai.revenge; return r;
  }, h.id);
  ok(B.quit === 0, 'B. course abandonnée : rien n\'est gardé'); ok(B.saved > 3 && B.saved === B.san, 'B. gardé dans la sauvegarde (' + B.saved + ')'); ok(B.next !== 0 && B.rev >= 60, 'B. s\'en souvient à la course suivante (' + B.rev.toFixed(0) + ' s)');
  ok(B.special, 'B. les défis n\'y touchent pas'); ok(B.n >= 3 && B.n <= 14 && B.end === 0, 'B. oublié après ' + B.n + ' courses propres');
  /* C : quatre départs par cas, huit pour l'agressif qui attaque (un seul départ va de 0 à 11 s : sur quatre, le hasard décide).
     Le caractère seul : le point fort et le point faible des voitures (05sx-fiche.js) sont retirés */
  await page.evaluate(() => { Fiche.apply = () => {}; });
  const cas = async (t, an, suit) => { const r = []; for (const s of t === 'agg' && suit ? [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4] : [1, 2, 3, 4]) r.push(await page.evaluate(duel, [t, an, suit, s])); return { att: r.reduce((a, x) => a + x.att, 0), block: r.reduce((a, x) => a + x.block, 0), tail: Math.max(...r.map((x) => x.tail)) }; };
  const a0 = await cas('agg', false, true), a1 = await cas('agg', true, true), c0 = await cas('cal', false, true), c1 = await cas('cal', true, true), b0 = await cas('agg', false, false), b1 = await cas('agg', true, false), d1 = await cas('cal', true, false);
  console.log('      derrière toi, à l\'attaque : agressif ' + a0.att.toFixed(1) + ' s, fâché ' + a1.att.toFixed(1) + ' s · prudent ' + c0.att.toFixed(1) + ' s, méfiant ' + c1.att.toFixed(1) + ' s · portes fermées devant toi : agressif ' + b0.block + ', fâché ' + b1.block + ', prudent méfiant ' + d1.block);
  ok(a1.att > a0.att, 'C. fâché, l\'agressif attaque plus'); ok(c1.att < 0.5 * c0.att, 'C. méfiant, le prudent n\'attaque presque plus'); ok(b1.block > b0.block && d1.block === 0, 'C. fâché, il ferme plus souvent la porte ; le prudent jamais');
  ok(Math.max(a1.tail, c1.tail) < 7, 'C. pas de choc fort par l\'arrière contre toi (' + Math.max(a1.tail, c1.tail).toFixed(1) + ' m/s)');
  const ev = await page.evaluate(() => { const { G, p, b, at } = __c.pair([2]), T = NASDES.Track; b.ai.trait = 'agg'; b.ai.foe = p.id; b.ai.revenge = 90; b.ai.mem = 3; at(p, 300, 0.2); at(b, 285, 0.5); b.pj.lat = 0; p.ctrl = (c) => { c.thr = 0.1; c.brk = 0; c.steer = 0; }; for (let i = 0; i < 600 && b.ai.revenge > 0; i++) G.update(1 / 60); return { rev: b.ai.revenge, mem: b.ai.mem, d: T.wrapDelta(b.pj.s, p.pj.s) }; });
  ok(ev.rev === 0 && ev.mem < 1.5 && ev.d > 0, 'C. repassé devant, il est quitte (reproche ' + ev.mem.toFixed(1) + ')');
  /* coup exprès (refonte 2027) : rare, léger, et toujours puni */
  const X = await page.evaluate(() => {
    const r = []; for (const mem of [2, 9]) for (let k = 0; k < 6; k++) {
      const { G, p, b, at } = __c.pair([k + 1]), T = NASDES.Track, m = []; G.noPen = false; let s = 300; while (Math.abs(T.curvAt(s)) + Math.abs(T.curvAt(s + 120)) > 1e-3) s += 20;
      const t0 = G.toast, pi = G.processImpacts; let vn = 0, n = 0, ram = 0; G.toast = function (t) { m.push(t); return t0.apply(this, arguments); };
      G.processImpacts = function (d) { for (const e of Impacts) if (e.b && e.vn > 2) { n++; vn = Math.max(vn, e.vn); } return pi.call(this, d); };
      b.ai.trait = 'agg'; b.ai.foe = p.id; b.ai.revenge = 90; b.ai.mem = mem; at(p, s, 0.5); at(b, s, 0.5); for (const [c, l] of [[p, -1.6], [b, 1.6]]) { const f = T.frame(s, {}); c.x += f.lx * l; c.z += f.lz * l; c.pj.lat = l; }
      p.ctrl = (c, d) => { NASDES.AI.control(c, d, G); c.steer = 0; }; const sd = G.rand; G.rand = () => 0.3;
      for (let i = 0; i < 60 * 5; i++) { G.update(1 / 60); if (b.ai.ram > 0) ram = 1; } G.rand = sd; G.toast = t0; G.processImpacts = pi;
      r.push({ mem, ram, n, vn, pen: (G.stewards || []).filter((e) => e.why === 'expres' && e.res === 'pen').length, s: b.penTot, said: m.filter((x) => /contact volontaire/.test(x)).length, left: b.ai.mem });
    } return r;
  });
  const X0 = X.filter((x) => x.mem < 4), X1 = X.filter((x) => x.mem > 4 && x.ram && x.n), vm = Math.max(0, ...X1.map((x) => x.vn));
  ok(X0.every((x) => !x.ram), 'C. coup exprès : jamais pour un petit reproche'); ok(X1.length >= 3 && X1.every((x) => x.pen === 1 && x.said === 1), 'C. coup exprès : ' + X1.length + ' sur 6, tous punis et annoncés'); ok(vm < 7, 'C. coup exprès : jamais violent (' + vm.toFixed(1) + ' m/s)');
  if (process.argv.includes('--trace')) console.log(JSON.stringify(X));
  /* D */
  const D = await page.evaluate(() => {
    const { G, p, b, at } = __c.pair([1]), msg = [], t0 = G.toast; G.toast = function (t) { msg.push(t); return t0.apply(this, arguments); };
    b.ai.trait = 'agg'; b.ai.foe = p.id; b.ai.revenge = 1e5; const c = G.cars.find((x) => x.ai && x !== p && x !== b && !x.absent); c.gone = false; c.ai.trait = 'def'; c.ai.foe = p.id; c.ai.revenge = 1e5;
    at(p, 300, 0.6); at(b, 280, 0.6); at(c, 260, 0.6); for (let i = 0; i < 900; i++) G.update(1 / 60); G.toast = t0; for (const x of [b, c]) { x.ai.foe = p.id; x.ai.revenge = 1e5; } G.updateRanking(); G.drawTower();          // celui qui est repassé devant est quitte : on remet la rancune pour juger l'affichage
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', cancelable: true })); Classement.tick(G, 1);
    return { msg: msg.filter((m) => /Méfie-toi/.test(m)), tower: document.querySelectorAll('#tower .hm').length, full: document.querySelectorAll('#standings .hmt').length, you: document.querySelectorAll('#standings .hm').length };
  });
  ok(D.msg.length === 1, 'D. un seul message : ' + D.msg.join(' / ')); ok(D.tower >= 1 && D.full >= 2 && D.full === D.you, 'D. tour ' + D.tower + ' « ! », classement complet : ' + D.you + ' fâchés, écrits en toutes lettres');
  if (out) { fs.mkdirSync(out, { recursive: true }); await page.screenshot({ path: path.join(out, 'caracteres.png') }); }
  /* carrière */
  const E = await page.evaluate(() => {
    const G = NASDES.Game; window.dispatchEvent(new KeyboardEvent('keyup', { key: 'Tab' })); const cr = G.career; if (!cr) return null;
    const S = { 1: { grudge: 5 }, 2: { grudge: 0 } }, F = { mode: 'career', career: { drivers: S }, player: G.player, cars: G.cars, race: G.race }; const a = G.cars[1].ai, b = G.cars[2].ai; Humeur.start(F); const m = [a.mem, a.revenge > 0, b.revenge]; b.mem = 2; b.memOn = true; Humeur.save(F); return { m, g: [S[1].grudge, S[2].grudge] };
  });
  ok(E && E.m[0] === 5 && E.m[1] && E.g[0] === 5 && E.g[1] === 2, 'E. carrière : rancune lue dans le pilote et rendue à la fin');
  ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs[0] : ''));
  await br.close(); L.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

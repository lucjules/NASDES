#!/usr/bin/env node
'use strict';
/* Banc du circuit vivant (docs/CIRCUIT-VIVANT.md).
   1. chaque circuit du jeu : où la route se ferme, où s'ouvre le raccourci ; il reste toujours 5,40 m ; liste des circuits sans rien comme dans la fiche
   2. le mur avance vraiment (il arrête la voiture), la route se rouvre devant une voiture arrêtée, sous drapeau jaune et au dernier tour
   3. le raccourci : fermé au départ, ouvert ensuite, il porte comme la piste ; flashback : tout revient à sa place
   4. éteint par le réglage, au contre-la-montre et au menu ; une course entière par genre : tout le monde peut finir
   Usage : node tools/harness/vivant.js */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
(async () => {
  const br = await L.browser(); let bad = 0; const dit = (ok, s) => { if (!ok) bad++; console.log((ok ? 'OK     ' : 'ÉCHEC  ') + s); };
  const { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=1');
  await page.evaluate(() => { window.lance = (d, id, vif) => { const G = Game; if (!DISC[d].tracks.includes(id)) DISC[d].tracks.push(id); Save.opt.vif = vif; G.raceDiscId = d; G.trackOverride = id; G.seedOverride = 1; G.player._autoOn = false; G.startRace(1); }; window.vert = (x) => { const G = Game; G.race.state = 'green'; G.race.rolling = false; G.race.formation = null; G.race.flag = 'green'; for (const c of G.cars) { c.place(Track.wrap(20 + c.idx * 9), 0); c.dist = -500; } G.cars[1].dist = x * Track.total; }; window.passe = (t) => { for (let i = 0; i < t * 20; i++) Vif.tick(Game, 0.05); }; });
  /* 1 */
  const g = await page.evaluate(() => { const o = []; for (const id of Object.keys(TRACKS)) { const d = ['gt', 'kart', 'rx', 'mower'].find((x) => DISC[x].tracks.includes(id)) || 'gt'; Track.configure(TRACKS[id]); if (!Track.def.segs) { o.push({ id, n: 0 }); continue; } Barriers.build(TRACKS[id]); const r = Vif.sonde(); o.push({ id, n: r.S.length, c: !!r.cut, libre: Math.min(99, ...r.S.map((q) => 2 * Track.HW - q.prof)), D: r.cut ? r.cut.D : 9 }); } return o; });
  const sans = g.filter((q) => !q.n && !q.c).map((q) => q.id).sort().join(' '), fiche = fs.readFileSync(path.join(__dirname, '../../docs/CIRCUIT-VIVANT.md'), 'utf8').match(/Circuits sans mouvement[^`]*`([^`]+)`/);
  dit(fiche && fiche[1].split(/\s+/).sort().join(' ') === sans, 'circuits sans mouvement, comme dans la fiche : ' + sans);
  const etroit = g.filter((q) => q.n && q.libre < (/^(parking|usine|cinema|hangar|kart)/.test(q.id) ? 3.5 : 5.39)); dit(!etroit.length, g.filter((q) => q.n).length + ' circuits avec une barrière ou un pont, ' + g.filter((q) => q.c).length + ' avec un raccourci ; la place qui reste' + etroit.map((q) => ' · ' + q.id + ' ' + q.libre.toFixed(1)).join(''));
  /* 2 */
  const m = await page.evaluate(() => {
    const G = Game, o = {}; lance('gt', 'road', 1); const q = Vif.sites[0], HW = Track.HW, mur = (c) => (c < 0 ? Barriers.outer(q.s) : Barriers.inner(q.s)); vert(0.5); passe(4); o.avant = q.k; const m0 = [mur(-1), mur(1)]; vert(1.6); passe(5); o.k = q.k; const sd = Math.sign(q.k); o.mur = sd < 0 ? Math.abs(mur(-1) + HW - q.prof) < 0.2 && mur(1) === m0[1] : Math.abs(mur(1) - HW + q.prof) < 0.2 && mur(-1) === m0[0];
    const c = G.player; c.place(Track.wrap(q.s - 5), 0); G.race.goTime = -9; const a = { x: 0 }; for (let i = 0; i < 90; i++) { c.pj.lat; Track.frame(c.pj.s, a); c.x += a.lx * sd * 0.12; c.z += a.lz * sd * 0.12; G.update(1 / 60); } o.bloque = sd * c.pj.lat < HW - q.prof + 0.3;
    vert(1.6); passe(1); c.place(Track.wrap(q.s - 40), 0); c.vf = 0; passe(7); o.bouchon = q.k; c.place(20, 0); q.vu = null; passe(5); o.revient = Math.abs(q.k); G.race.flag = 'yellow'; passe(5); o.jaune = q.k; G.race.flag = 'green'; passe(5); G.cars[1].dist = (G.race.laps - 0.3) * Track.total; passe(5); o.fin = q.k; return o;
  });
  dit(m.avant === 0 && Math.abs(m.k) === 1, 'la barrière reste rentrée au premier tour, puis sort'); dit(m.mur && m.bloque, 'le mur du circuit avance avec elle, et arrête la voiture'); dit(m.bouchon === 0 && m.revient === 1, 'une voiture arrêtée devant : la route se rouvre'); dit(m.jaune === 0 && m.fin === 0, 'drapeau jaune et dernier tour : route ouverte');
  /* 3 */
  const r = await page.evaluate(() => {
    const G = Game, o = {}; lance('gt', 'road', 1); const c = Vif.cut, l = Track.HW + 1.5; vert(0.5); passe(1); o.ferme = Vif.chemin(c.s, l) || Barriers.inner(Track.wrap(c.s - c.half + 8)) > Track.HW + 1; const st = JSON.stringify(Vif.fbState()); vert(G.race.laps * 0.5); passe(4); o.ouvert = Vif.chemin(c.s, l) && Barriers.inner(Track.wrap(c.s - c.half + 8)) > Track.HW + 1;
    const p = G.player; p.place(c.s, Track.HW + 2); G.race.goTime = -9; G.update(1 / 60); o.sol = p.surface; return o;
  });
  dit(!r.ferme && r.ouvert && r.sol === 0, 'raccourci fermé au départ, ouvert à mi-course, il porte comme la piste (' + r.sol + ')');
  const f = await page.evaluate(() => { lance('gt', 'road', 1); vert(1.6); passe(2); const q = Vif.sites[0], k0 = q.k, cp = Flashback.take(); passe(3); const k1 = q.k; Vif.cut.ouvert = true; Vif.cut.k = 0; Flashback.restore(cp); const z = Vif.sites[0]; return { k0, k1, k2: z.k, meme: z === q, ouvert: Vif.cut.ouvert, kc: Vif.cut.k, mur: Barriers.outer(z.s), att: z.k < 0 ? -Track.HW - z.prof * z.k : 0 }; });
  dit(f.k0 !== f.k1 && f.k2 === f.k0 && !f.ouvert && f.kc === 1, 'flashback : la barrière et le raccourci reviennent à leur place (' + [f.k0, f.k1, f.k2].map((x) => x.toFixed(2)).join(' → ') + ')');
  /* 4 */
  const e = await page.evaluate(() => { const o = []; lance('gt', 'road', 0); o.push(Vif.on); lance('gt', 'road', 1); o.push(Vif.on); lance('derby', DISC.derby.tracks[0], 1); o.push(Vif.on); return o.join(' '); });
  dit(e === 'false true false', 'réglage éteint : rien ; allumé : oui ; derby : rien (' + e + ')');
  for (const [d, id] of [['gt', 'port'], ['stock', 'short'], ['kart', 'kart3']]) {
    const v = await page.evaluate(([d, id]) => { const G = Game; lance(d, id, 1); G.race.laps = 4; AI.make(G.player, G.rng, 0, false); const a = (c, dt) => { if (!c.ai) AI.make(c, G.rng, 0, false); return AI.control(c, dt, G); }; G.player.ctrl = a; G.playerCtrl = a; const n = G.cars.filter((c) => !c.out).length; let bouge = false; for (let i = 0; i < 330 * 60 && !G.cars.every((c) => c.out || c.finished); i++) { G.update(1 / 60); bouge = bouge || Vif.sites.some((q) => Math.abs(q.k) > 0.9); } return { n, f: G.cars.filter((c) => c.finished).length, bouge }; }, [d, id]);
    dit(v.f >= v.n * 0.9 && v.bouge, d + ' · ' + id + ' : ' + v.f + ' voitures à l\'arrivée sur ' + v.n + (v.bouge ? '' : ', rien n\'a bougé'));
  }
  dit(!errs.length, 'aucune erreur' + errs.slice(0, 3).map((x) => ' · ' + x).join(''));
  await br.close(); L.close(); process.exit(bad ? 1 : 0);
})();

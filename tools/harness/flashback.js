/* Flashback proposé quand la voiture du joueur est hors course (15zzl-flashback.js, Game.updateCaution).
   Cas : 1 · abandonner → course terminée, célébration et résultats ; 2 · reprendre → course au vert, voiture remise en état ;
   3 · la course se termine dans le même pas (temps limite ; derby, où la voiture détruite finit la partie) → pas de flashback par-dessus
   l'arrivée : la fin s'enchaîne seule. Avant, l'écran du flashback s'ouvrait au milieu du pas et l'arrivée restait bloquée derrière.
   Image pendant et après le retour en arrière : 4 · hauteur de chaque voiture comparée à celle de la course (pont, sauts) ; 5 · après une
   sortie de piste : disques rougis sur leurs roues, tôle, traces de pneus et débris de l'instant choisi, puis annulation ou reprise à l'identique.
   Usage : node tools/harness/flashback.js [--cas=ecran|hauteur|image] */
const L = require('./lib.js');
const fails = [], ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) fails.push(m); };
const SAVE = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { qualy: 0, tvintro: 0 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) };
async function one(br, name, disc, track, what) {
  const o = await L.open(br, 'fixedres=1&seed=1', { storage: SAVE }), p = o.page;
  await p.waitForTimeout(600);
  await p.evaluate(([d, t]) => {
    const G = NASDES.Game; G.hideTitle(); G.endSpecial(); G.setMode('quick'); G.trackOverride = t; G.raceDiscId = d;
    G.startRace(21); G.race.laps = 6; G.race.state = 'menu'; G.beginRace(); if (typeof Tele !== 'undefined') Tele.skip();
  }, [disc, track]);
  for (let i = 0; i < 40; i++) { await L.sim(p, 1, { drawEvery: 0, auto: true }); if (await p.evaluate(() => { const G = NASDES.Game; return G.race.state === 'green' && G.time - G.race.greenTime > 8; })) break; }
  const r = await p.evaluate((what) => {
    const G = NASDES.Game, P = G.player, R = G.race, st = () => ({ state: R.state, fb: Flashback.on, rep: Replay.on.v, out: P.out, dmg: Math.round(P.dmg), endT: R.endT, pod: !!Podium.on, res: document.getElementById('results').classList.contains('on') });
    const A = { why: Flashback.why() };
    P.dmg = 100; P.out = true; P.stillT = 2.1; P.vx = P.vz = 0;          // épave à l'arrêt depuis deux secondes : le moment où le flashback est proposé
    if (what === 'limit') { const u = Rules.update; Rules.update = function () { const x = u.apply(this, arguments); Rules.update = u; G.onTimeLimit(); return x; }; }
    for (let k = 0; k < 4; k++) G.update(1 / 60);
    A.open = st(); if (Flashback.on) { if (what === 'resume') Flashback.resume(); else if (what !== 'limit') Flashback.close(true); }          /* temps limite : on laisse l'écran ouvert, comme un joueur qui attend */
    for (let i = 0; i < 300; i++) G.update(1 / 60); A.end = st(); A.pos = P.finishPos; A.der = P.derbyOut; return A;
  }, what);
  const t = '[' + name + '] ', e = r.end;
  ok(r.why === '', t + 'flashback possible à ce moment' + (r.why ? ' : ' + r.why : ''));
  if (what === 'cancel' || what === 'resume') ok(r.open.fb && r.open.state === 'green', t + 'le flashback est proposé avant l\'abandon');
  else ok(!r.open.fb && !r.open.rep && r.open.state === 'finished', t + 'la course est finie : pas de flashback par-dessus');
  if (what === 'resume') ok(e.state === 'green' && !e.fb && !e.rep && !e.out && e.dmg < 100, t + 'reprise : course au vert, voiture en état (' + e.dmg + ' % de dégâts)');
  else ok(e.state === 'finished' && !e.rep && e.endT > 4 && e.pod && e.res, t + 'arrivée, célébration et résultats s\'enchaînent (' + e.endT.toFixed(1) + ' s après l\'arrivée)');
  if (what === 'derby') ok(r.der && r.pos > 1, t + 'la voiture détruite garde sa place d\'éliminée (P' + r.pos + ')');
  ok(!o.errs.length, t + 'aucune erreur de page' + (o.errs.length ? ' : ' + o.errs[0] : ''));
  await o.ctx.close();
}
/* course lancée, l'IA conduit ; H : horloge simulée (L.CLOCK), le flashback se règle sur le temps réel */
async function course(br, disc, track, q, sec) {
  const S = JSON.parse(SAVE['ovalia.save.v3']); S.opt.quality = q; S.opt.qv = 4;
  const o = await L.open(br, 'fixedres=1&seed=1', { storage: { 'ovalia.save.v3': JSON.stringify(S) }, init: L.CLOCK }), p = o.page;
  await p.waitForTimeout(500);
  await p.evaluate(([d, t]) => {
    const G = NASDES.Game; G.hideTitle(); G.endSpecial(); G.setMode('quick'); G.trackOverride = t; G.raceDiscId = d;
    G.profile.opt.weather = 0; G.startRace(21); G.race.laps = 8; G.race.state = 'menu'; G.beginRace(); if (typeof Tele !== 'undefined') Tele.skip();
    window.pas = (n, f) => { const H = window.__horloge; H.start(); for (let i = 0; i < n; i++) { H.step(1 / 60); G.update(1 / 60); if (f) f(i); } H.stop(); };
  }, [disc, track]);
  await L.sim(p, sec, { drawEvery: 0 });
  return o;
}
async function hauteur(br, name, disc, track, sec) {
  const o = await course(br, disc, track, 2, sec), t = '[' + name + '] ';
  const r = await o.page.evaluate(() => {
    const G = NASDES.Game, LOG = []; let max = 0, vols = 0, at = '';
    window.pas(60 * 15, () => LOG.push([Replay.now(), G.cars.map((c) => (c.air && vols++, c.gone ? null : c.group.position.y))]));
    if (!Flashback.open()) return { why: Flashback.why() || 'refusé' };
    /* une image enregistrée tous les 1/15 s : on compare à l'instant de course le plus proche à moins d'une image du replay */
    const chk = () => {
      const t = Replay.P.t + Replay.STEP, near = LOG.filter((l) => Math.abs(l[0] - t) < 0.08); if (near.length < 6) return;          /* bord du relevé */
      G.cars.forEach((c, i) => { let e = Infinity; for (const l of near) if (l[1][i] != null) e = Math.min(e, Math.abs(l[1][i] - c.group.position.y)); if (e < 1e9 && e > max && !c.gone) { max = e; at = c.name + ' à ' + t.toFixed(1) + ' s' + (c.ovLift ? ', tonneau' : ''); } });
    };
    window.pas(150, chk); Input.keys.left = true; window.pas(360, chk); Input.keys.left = false; Input.keys.right = true; window.pas(120, chk); Input.keys.right = false;
    Flashback.resume(); const tr = Replay.now(), ref = LOG.reduce((a, b) => (Math.abs(b[0] - tr) < Math.abs(a[0] - tr) ? b : a)); window.pas(1);
    let fin = 0; G.cars.forEach((c, i) => { if (!c.gone && ref[1][i] != null) fin = Math.max(fin, Math.abs(c.group.position.y - ref[1][i])); });
    /* voitures reposées ailleurs (drapeau rouge, remise en piste) : elles restent au sol, sans prendre la différence de hauteur pour un saut */
    let pose = 0; if (Track.def.jumps) for (let k = 0; k < 4; k++) { G.cars.forEach((c, i) => { if (!c.gone) { c.flip = null; c.place((k + 1) * Track.total / 5 - 9 * i, 0); } }); window.pas(40, () => { for (const c of G.cars) if (!c.gone && !c.flip && !c.roof) pose = Math.max(pose, c.group.position.y - Track.heightAt(c.pj.bank, c.pj.lat) - Track.elevAt(c.pj.s)); }); }
    return { max, at, fin, vols, pose };
  });
  ok(!r.why && r.max < 0.35, t + 'hauteur juste pendant le retour en arrière (écart ' + (r.why || r.max.toFixed(2) + ' m ' + r.at) + ')');
  ok(r.fin < 0.35, t + 'hauteur juste à la reprise (écart ' + (r.fin || 0).toFixed(2) + ' m' + (r.vols ? ', avec des sauts' : '') + ')');
  if (r.vols) ok(r.pose < 0.4, t + 'voitures reposées ailleurs : elles restent au sol (' + r.pose.toFixed(2) + ' m)');
  ok(!o.errs.length, t + 'aucune erreur de page' + (o.errs.length ? ' : ' + o.errs[0] : '')); await o.ctx.close();
}
async function image(br) {
  const o = await course(br, 'tour', 'vallon', 6, 16), t = '[sortie de piste] ';
  const r = await o.page.evaluate(() => {
    const G = NASDES.Game, P = G.player, V = new THREE.Vector3(), M = new THREE.Matrix4(), out = {};
    const sum = (a) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * (1 + i % 7); return +s.toFixed(3); };
    const vues = () => { const a = Skid.mesh ? Skid.mesh.geometry.attributes.color.array : [], n = a.length; let k = 0; for (let i = 3; i < n; i += 16) if (a[i] > 0 || a[i + 8] > 0) k++; return k; };
    const deb = () => { let n = 0; for (let i = 0; i < 2000; i++) { const p = FX.piece(i); if (!p) break; if (p.life > 0 && i < 220) n++; } return n; };          // les débris (220 premiers), pas les étincelles ni les éclats : une image, comme la fumée, que le retour n'a pas à refaire
    const etat = () => ({ tole: sum(P.geo.attributes.position.array), traces: vues(), debris: deb(), pieces: Parts.count, y: +P.group.position.y.toFixed(3), perdu: P.lost | 0, dz: JSON.stringify(P.dz) });
    /* écart entre chaque disque dessiné et la roue la plus proche (son os, déplacé par les chocs et la suspension) */
    const disques = () => {
      let B = null; G.scene.traverse((x) => { if (x.name === 'disquesRougis' || (x.isInstancedMesh && x.material.toneMapped === false && x.geometry.type === 'CylinderGeometry')) B = x; }); G.render(); if (!B) return { n: 0, max: 0 };
      const W = []; for (const c of G.cars) if (!c.gone) { c.group.updateMatrixWorld(true); if (!c.wRig || !c.wRig.mesh.visible) { for (const w of c.wheels) W.push(new THREE.Vector3(w.gx != null ? w.gx : w.x, w.y, w.z).applyMatrix4(c.pivot.matrixWorld)); continue; } c.wRig.bones.slice(1).forEach((b, k) => { const w = c.wRig.W[k].w; W.push(new THREE.Vector3((w.gx != null ? w.gx : w.x) - c.wRig.W[k].cx, 0, 0).applyMatrix4(b.matrixWorld)); }); }
      let max = 0, n = 0; const p = P.group.position; for (let i = 0; i < B.count; i++) { B.getMatrixAt(i, M); V.setFromMatrixPosition(M); if (V.distanceTo(p) > 40) { if (!G.cars.some((c) => !c.gone && c.group.position.distanceTo(V) < 6)) max = Math.max(max, 99); continue; } n++; const e = Math.min(...W.map((w) => w.distanceTo(V))); max = Math.max(max, e); } return { n, max: +max.toFixed(3) };
    };
    const D = []; out.avant = null; const old = P.ctrl; window.pas(60); const LOG = []; const note = () => { if (!LOG.length || Flashback.ring.length && Flashback.ring[Flashback.ring.length - 1] !== LOG[LOG.length - 1].cp) LOG.push(Object.assign({ cp: Flashback.ring[Flashback.ring.length - 1] }, etat())); };
    note(); window.pas(90, note);
    /* gros freinage, tête-à-queue, puis le mur */
    P.ctrl = (c) => { c.thr = 0; c.brk = 1; c.steer = 0; }; window.pas(40, note); D.push(disques());
    P.ctrl = (c) => { c.thr = 0; c.brk = 0.3; c.steer = 1; }; P.w += 2.5; window.pas(50, note);
    for (let i = 0; i < 3; i++) { G.hurt(P, 26, Math.sin(P.th) * 2, Math.cos(P.th) * 2, -Math.sin(P.th), -Math.cos(P.th), { vn: 24, x: P.x, z: P.z }); window.pas(20, note); }
    P.ctrl = (c) => { c.thr = 0; c.brk = 1; c.steer = 0; }; window.pas(20, note); D.push(disques()); out.roue = Math.hypot(...Chassis.off(P, 0)) + Math.hypot(...Chassis.off(P, 1));
    out.live = etat(); out.why = Flashback.why(); if (out.why) return out;
    /* le frein est encore serré à l'ouverture : les disques sont rouges */
    Flashback.open(); Flashback.F.goal = Flashback.F.t0 + 0.3; let F = Flashback.F; const suite = []; window.pas(200, (i) => { if (i % 10 === 0) suite.push(disques()); });
    out.max = Math.max(...D.map((d) => d.max), ...suite.map((d) => d.max)); out.vus = suite.filter((d) => d.n).length + D.filter((d) => d.n).length;
    { const cp = F.list[F.shown], ref = LOG.find((l) => l.cp === cp); out.choisi = etat(); out.ref = ref && { tole: ref.tole, traces: ref.traces, debris: ref.debris, pieces: ref.pieces }; }
    Flashback.close(true); G.render(); out.annule = etat();
    Flashback.open(); F = Flashback.F; F.goal = F.t0 + 0.3; window.pas(200); const cp = F.list[F.shown], ref = LOG.find((l) => l.cp === cp); Flashback.resume(); out.repris = etat(); out.ref2 = ref && Object.assign({}, ref, { cp: 0 }); P.ctrl = old; window.pas(60); D.length = 0; D.push(disques()); out.max2 = D[0].max;
    return out;
  });
  const same = (a, b, k) => a && b && k.every((x) => a[x] === b[x]), K = ['tole', 'traces', 'debris', 'pieces'], dit = (a, b, k) => (same(a, b, k || K) ? '' : ' : ' + K.concat('perdu', 'y', 'dz').map((k) => k + ' ' + (a && a[k]) + ' / ' + (b && b[k])).join(', '));
  ok(!r.why && r.live.tole !== (r.ref || {}).tole && r.live.traces > 0 && r.live.debris > 0 && r.roue > 0.02, t + 'l\'accident a bien eu lieu (tôle, roue déplacée de ' + (r.roue || 0).toFixed(2) + ' m, ' + r.live.traces + ' traces, ' + r.live.debris + ' débris)' + (r.why ? r.why : ''));
  ok(r.vus > 1 && r.max < 0.12, t + 'disques rougis sur leurs roues, pendant la course et le retour en arrière (écart ' + r.max + ' m, vus sur ' + r.vus + ' images)');
  ok(same(r.choisi, r.ref, K), t + 'à l\'instant choisi : tôle, traces et débris de cet instant' + dit(r.choisi, r.ref));
  ok(same(r.annule, r.live, K.concat('dz', 'perdu', 'y')), t + 'annuler : tout revient comme avant' + dit(r.annule, r.live, K.concat('dz', 'perdu', 'y')));
  ok(same(r.repris, r.ref2, K), t + 'reprendre : la voiture et la piste de cet instant' + dit(r.repris, r.ref2)); ok(r.max2 < 0.12, t + 'une seconde après la reprise, les disques suivent les roues');
  ok(!o.errs.length, t + 'aucune erreur de page' + (o.errs.length ? ' : ' + o.errs[0] : '')); await o.ctx.close();
}
const CAS = (process.argv.find((a) => a.startsWith('--cas=')) || '').slice(6);
(async () => {
  const br = await L.browser();
  if (!CAS || CAS === 'image') await image(br);
  if (!CAS || CAS === 'hauteur') await Promise.all([hauteur(br, 'pont', 'gt', 'pont', 30), hauteur(br, 'sauts', 'monster', 'stadium', 12), hauteur(br, 'crêtes', 'gt', 'ring', 40)]);
  if (!CAS || CAS === 'ecran') {
  await Promise.all([one(br, 'stock-car, abandonner', 'stock', 'short', 'cancel'), one(br, 'stock-car, reprendre', 'stock', 'short', 'resume')]);
  await Promise.all([one(br, 'stock-car, temps limite', 'stock', 'short', 'limit'), one(br, 'derby, voiture détruite', 'derby', 'eight', 'derby')]);
  }
  await L.close(br);
  console.log(fails.length ? fails.length + ' ÉCHEC(S)' : 'TOUT PASSE'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

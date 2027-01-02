// Pénalités et commissaires (audit 8, lot E)
//   node tools/audit/penal.js [--pairs=gp:road,gt:road,…] --sec=240 --seeds=1,2 [--skip=A,B,C] [--detail]
// Partie A : courses entre IA (le joueur conduit par l'IA), en règles complètes : ce que les commissaires ont vu et décidé, par motif
//   et par sanction. (Avant le lot E, ce banc courait en règles simplifiées, celles de la course rapide par défaut : pénalités coupées.)
// Partie C : en vraie course (gt:road) : coût réel d'un passage et d'un stop-and-go contre la sanction quand on l'ignore, secondes
//   purgées à l'arrêt, arrêt réel contre la sanction d'une règle d'arrêt sautée, IA qui rend une place, carte « REVOIR » et touche T.
// Partie B : cas posés à la main, un par règle du commissaire (choc par l'arrière, coup de frein sans raison, freinage pour un virage,
//   changement de ligne, porte refermée, pas à sa hauteur, effet domino, retour en piste), puis la mécanique des pénalités (secondes
//   purgées à l'arrêt, ajoutées à l'arrivée avec reclassement, passage non fait = +30 s sans tour perdu, conversion en fin de course,
//   stop-and-go de 10 s sans intervention, coût d'un passage et d'un arrêt contre la sanction d'une règle sautée) et la proposition
//   « REVOIR » d'une décision qui concerne le joueur.
// Critères (sortie non nulle si l'un échoue) : voir CRIT plus bas.
const L = require('../harness/lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const pairs = arg('pairs', 'gp:road,gt:road,stock:inter,indy:inter,kart:kart1,gt:vallon,gp:urbain,freg:roads,hyper:sarthe,late:short').split(',').map((x) => x.split(':')), sec = +arg('sec', 240), seeds = arg('seeds', '1,2').split(',').map(Number);
const skip = arg('skip', '').split(','), detail = process.argv.includes('--detail');
const fails = [], ok = (name, cond, info) => { console.log((cond ? '  OK    ' : '  ÉCHEC ') + name + (info ? ' · ' + info : '')); if (!cond) fails.push(name); };
(async () => {
  const br = await L.browser();
  const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { limits: 1, msgs: 1 }, meta: { tuto: 1 } }) }, viewport: { width: 480, height: 270 }, timeout: 90000 });

  /* ---------- A : courses entre IA ---------- */
  if (!skip.includes('A')) {
    console.log('A · courses entre IA (' + sec + ' s)');
    const tot = { races: 0, pens: 0, ai: 0, pl: 0, maxCar: 0, lapPen: 0, inc: 0, res: {}, why: {}, kind: {}, served: 0, given: 0, cons: {} };
    for (const [d, t] of pairs) for (const seed of seeds) {
      const r = await page.evaluate(([d, t, sec, seed]) => {
        const N = window.NASDES, G = N.Game, AI = N.AI; Save.quick.last.rules = 'full'; G.raceDiscId = d; G.trackOverride = t; G.startRace(seed);          // règles complètes (la course rapide part en règles simplifiées, sans pénalités)
        AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, dd) => AI.control(c, dd, G);
        const toasts = []; const tst = G.toast; G.toast = function (m) { toasts.push(String(m)); return tst.apply(this, arguments); };
        const dt = 1 / 60; let err = null;
        try { for (let i = 0; i < Math.round(sec / dt); i++) { G.update(dt); if (G.race.state === 'qualy' && G.qresOpen) Qualy.go(G); if (G.race.state === 'finished') break; } } catch (e) { err = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
        G.toast = tst;
        const P = (G.penLog || []).map((e) => ({ id: e.id, why: e.why, k: e.k || 's', s: e.s || 0 })), per = {};
        for (const e of P) per[e.id] = (per[e.id] || 0) + 1;
        const S = (G.stewards || []).map((x) => ({ res: x.res, why: x.why, vn: x.vn, a: x.a, b: x.b, cons: x.cons || '', s: x.s, k: x.k, lap: x.lap, g: x.g }));
        const dts = P.filter((e) => e.k === 'dt' || e.k === 'sg').length, open = G.cars.filter((c) => c.pen).length;
        return { err, laps: G.player.lapNo, P, per, S, dts, open, toasts: toasts.filter((m) => /énalit|vertissement|ommissaires/i.test(m)).slice(0, 6), lim: G.cars.reduce((s, c) => s + (c.limitsN || 0), 0) };
      }, [d, t, sec, seed]);
      tot.races++; tot.pens += r.P.length; tot.ai += r.P.filter((e) => e.id !== 0).length; tot.pl += r.P.filter((e) => e.id === 0).length;
      tot.maxCar = Math.max(tot.maxCar, ...Object.values(r.per), 0); tot.lapPen += r.P.filter((e) => e.why === 'lap').length; tot.inc += r.S.length;
      tot.given += r.dts; tot.served += r.dts - r.open;
      for (const e of r.P) { tot.why[e.why] = (tot.why[e.why] || 0) + 1; tot.kind[e.k] = (tot.kind[e.k] || 0) + 1; }
      for (const x of r.S) { tot.res[x.res] = (tot.res[x.res] || 0) + 1; if (x.cons) tot.cons[x.cons] = (tot.cons[x.cons] || 0) + 1; }
      const res = {}; for (const x of r.S) res[x.res + ':' + x.why] = (res[x.res + ':' + x.why] || 0) + 1;
      console.log(' ', d + ':' + t, 'graine', seed, '·', r.laps, 'tours ·', r.P.length, 'pénalités', JSON.stringify(r.P.map((e) => (e.id === 0 ? 'J' : '#' + e.id) + ' ' + e.why + ' ' + (e.k === 'dt' || e.k === 'sg' ? e.k : e.s + 's'))),
        '· incidents', r.S.length, JSON.stringify(res), r.err ? ' · ERREUR ' + r.err : '');
      for (const m of r.toasts) console.log('       « ' + m + ' »');
      if (detail) for (const x of r.S) console.log('       T' + x.lap, '#' + x.a, '/ #' + x.b, x.why, '→', x.res + (x.res === 'pen' ? ' ' + (x.k === 'dt' || x.k === 'sg' ? x.k : x.s + ' s') : ''), 'choc', x.vn, 'm/s', x.cons ? '· ' + x.cons : '', JSON.stringify(x.g || {}));
      if (r.err) errs.push(r.err);
    }
    console.log('  total', JSON.stringify(tot));
    ok('A1 · l\'IA peut être punie', tot.ai >= 3, tot.ai + ' pénalités pour l\'IA en ' + tot.races + ' courses (avant : 0)');
    ok('A2 · pas d\'avalanche', tot.pens / Math.max(1, tot.races) <= 3 && tot.maxCar <= 3, (tot.pens / Math.max(1, tot.races)).toFixed(1) + ' pénalités par course, au plus ' + tot.maxCar + ' pour une voiture');
    ok('A3 · plus aucun tour de pénalité', tot.lapPen === 0, tot.lapPen + ' tour(s)');
    ok('A4 · les contacts ne sont pas tous punis', tot.inc === 0 || (tot.res.pen || 0) <= 0.5 * tot.inc, (tot.res.pen || 0) + ' pénalités sur ' + tot.inc + ' incidents jugés');
    ok('A5 · passages et stop-and-go faits', tot.given === 0 || tot.served >= tot.given - 1, tot.served + ' faits sur ' + tot.given);
  }

  /* ---------- B : cas posés à la main ---------- */
  if (!skip.includes('B')) {
    console.log('B · règles du commissaire et mécanique des pénalités');
    const B = await page.evaluate(() => {
      const N = window.NASDES, G = N.Game, AI = N.AI, out = {};
      Save.quick.last.rules = 'full'; G.raceDiscId = 'gt'; G.trackOverride = 'road'; G.startRace(5); out.noPen = !!G.noPen;
      AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, dd) => AI.control(c, dd, G);
      for (let i = 0; i < 60 * 90 && !(G.race.state === 'green' && !G.race.formation && !G.race.rolling && G.race.flag !== 'yellow' && G.time - G.race.greenTime > 20); i++) { G.update(1 / 60); if (G.race.state === 'qualy' && G.qresOpen) Qualy.go(G); }
      out.state = G.race.state + (G.race.formation ? ':formation' : '') + (G.race.rolling ? ':lancé' : '') + (G.race.flag === 'yellow' ? ':jaune' : '');
      const cars = G.cars.filter((c) => !c.absent && !c.out && !c.gone && c !== G.player);
      /* une ligne droite d'au moins 260 m et le début d'un virage serré */
      let sStr = null, sCor = null;
      for (let s = 0; s < Track.total && (sStr == null || sCor == null); s += 5) {
        let str = true; for (let d = 0; d <= 260; d += 10) if (isFinite(Track.cornerRadius(s + d, 0)) && Track.cornerRadius(s + d, 0) < 900) { str = false; break; }
        if (str && sStr == null && Math.abs(Track.sSigned(s)) > 700) sStr = s;
        if (sCor == null && !isFinite(Track.cornerRadius(s, 0)) && isFinite(Track.cornerRadius(s + 40, 0)) && Track.cornerRadius(s + 40, 0) < 60 && Math.abs(Track.sSigned(s)) > 700) sCor = s;
      }
      out.sStr = sStr; out.sCor = sCor;
      const F = {};
      const put = (c, s, lat, v, latV) => {          // voiture posée à l'abscisse s, à l'écart lat, à v m/s dans l'axe et latV m/s en travers
        c.place(s, lat); Track.frame(s, F); const th = Math.atan2(F.tx != null ? F.tx : Math.sin(c.pj.th), F.tz != null ? F.tz : Math.cos(c.pj.th));
        const t = c.pj.th, fx = Math.sin(t), fz = Math.cos(t), lx = Math.cos(t), lz = -Math.sin(t);
        c.th = t; c.vx = fx * v + lx * latV; c.vz = fz * v + lz * latV; c.vf = v; c.w = 0; c.stillT = 0; c.out = false; c.brk = 0; c.dmg = 0; c.flat = 0; c.capV = 0; c.blueT = 0;
        c._stw = { off: -99, bk: -99, hitT: -99, hitBy: -1, vT: 0, k: 0, v: [v, v, v, v, v, v, v, v] }; void th;
      };
      /* normale du choc comme la donne la physique (axe de moindre pénétration des deux boîtes) : dans l'axe de la piste pour un choc par
         l'arrière, en travers pour un choc de côté ; de a vers b */
      const ev = (a, b, vn, side) => { const t = a.pj.th, sg = side ? Math.sign(b.pj.lat - a.pj.lat || 1) : Math.sign(Track.wrapDelta(b.pj.s, a.pj.s) || 1);
        return side ? { a, b, vn, nx: Math.cos(t) * sg, nz: -Math.sin(t) * sg } : { a, b, vn, nx: Math.sin(t) * sg, nz: Math.cos(t) * sg }; };
      const who = (f) => (f.off ? (f.off === A ? 'A' : f.off === Bc ? 'B' : f.off === C ? 'C' : '?') : '-') + ':' + f.why;
      const A = cars[0], Bc = cars[1], C = cars[2]; for (const c of [A, Bc, C]) c.lapNo = Math.max(2, c.lapNo);          // après le premier tour (indulgence du premier tour : à part)
      const away = G.cars.filter((c) => c !== A && c !== Bc && c !== C && !c.absent); for (const c of away) c.absent = true;          // les autres voitures hors du jeu le temps des cas posés
      const L2 = A.hl + Bc.hl;
      if (sStr != null) {
        put(Bc, sStr + 30, 0, 60, 0); put(A, sStr + 30 - L2 + 0.1, 0, 66, 0); out.rear = who(Rules.fault(G, A, Bc, ev(A, Bc, 6)));
        put(Bc, sStr + 30, 0, 30, 0); Bc._stw.v = [70, 70, 70, 68, 60, 50, 40, 32]; Bc._stw.bk = G.time; Bc.brk = 1; put(A, sStr + 30 - L2 + 0.1, 0, 62, 0); A._stw.v = [70, 70, 70, 70, 70, 68, 66, 62];
        Bc._stw.v = [70, 70, 70, 68, 60, 50, 40, 32]; Bc._stw.bk = G.time; Bc.vf = 30; out.brakeTest = who(Rules.fault(G, A, Bc, ev(A, Bc, 9)));
        put(Bc, sStr + 30, -1, 60, 0); put(A, sStr + 30 - 1, 1.2, 60, -3); out.line = who(Rules.fault(G, A, Bc, ev(A, Bc, 5, true)));
        put(Bc, sStr + 30, -1, 60, 3); put(A, sStr + 30 - 1.5, 1.2, 60, 0); out.squeeze = who(Rules.fault(G, A, Bc, ev(A, Bc, 5, true)));
        put(Bc, sStr + 30, -1, 60, 3); put(A, sStr + 30 - L2 * 0.78, 0.9, 62, 0); out.notAlong = who(Rules.fault(G, A, Bc, ev(A, Bc, 5, true)));
        put(Bc, sStr + 30, -0.6, 60, 0); put(A, sStr + 30 - 1, 0.8, 60, 0); out.sideBySide = who(Rules.fault(G, A, Bc, ev(A, Bc, 5, true)));
        put(Bc, sStr + 30, 0, 50, 0); put(A, sStr + 30 - L2 + 0.1, 0, 56, 0); A._stw.hitT = G.time - 0.3; A._stw.hitBy = C.id; out.domino = who(Rules.fault(G, A, Bc, ev(A, Bc, 7)));
        put(Bc, sStr + 30, Track.HW - 2, 60, 0); put(A, sStr + 30 - 1, Track.HW + 0.4, 55, -3); A._stw.off = G.time - 0.4; out.rejoin = who(Rules.fault(G, A, Bc, ev(A, Bc, 5, true)));
        put(Bc, sStr + 30, 0, 12, 0); Bc.w = 2.5; Bc.th = Bc.pj.th + 1.2; put(A, sStr + 30 - L2 + 0.1, 0, 50, 0); out.spunAhead = who(Rules.fault(G, A, Bc, ev(A, Bc, 12)));
        /* perte de contrôle : celle qui vient sur l'autre dérive de 25° (cap contre trajectoire) */
        put(Bc, sStr + 30, -1, 60, 0); put(A, sStr + 30 - 1, 1.2, 55, -6); A.th = A.pj.th + 0.45; out.loss = who(Rules.fault(G, A, Bc, ev(A, Bc, 6, true)));
        /* effet domino de côté : celle qui vient sur l'autre (devant, à sa hauteur) venait d'être touchée par une troisième */
        put(Bc, sStr + 30, -1, 60, 0); put(A, sStr + 30 + 1, 1.2, 60, -3); A._stw.hitT = G.time - 0.3; A._stw.hitBy = C.id; out.sideDomino = who(Rules.fault(G, A, Bc, ev(A, Bc, 6, true)));
      }
      if (sCor != null) {
        const vn = Rules.vNeed(Bc); put(Bc, sCor + 10, 0, 0, 0); const need = Rules.vNeed(Bc);
        put(Bc, sCor + 10, 0, need * 0.92, 0); Bc._stw.v = [70, 70, 68, 62, 55, 48, 44, need * 0.92]; Bc._stw.bk = G.time; Bc.brk = 1; put(A, sCor + 10 - L2 + 0.1, 0, need * 0.92 + 6, 0);
        Bc._stw.v = [70, 70, 68, 62, 55, 48, 44, need * 0.92]; Bc._stw.bk = G.time; Bc.vf = need * 0.92; out.cornerBrake = who(Rules.fault(G, A, Bc, ev(A, Bc, 6))); out.need = Math.round(need); void vn;
      }
      /* jugement et sanctions : choc par l'arrière qui fait perdre une place (5 s), puis un qui met la victime hors d'usage (10 s) */
      const R = G.race; R.inq = []; G.stewards = []; G.penLog = []; A.cpen = 0; A.penS = 0; A.penF = 0; A.pen = null; A.warn = 0;
      put(Bc, sStr + 30, 0, 60, 0); put(A, sStr + 30 - L2 + 0.1, 0, 66, 0); Rules.contact(G, ev(A, Bc, 7)); const q = R.inq[0]; if (q) { q.k0 = Bc.rank; q.t -= 3; } Bc.rank += 1;
      Rules.judge(G); out.j5 = G.stewards.length ? G.stewards[0].res + ':' + G.stewards[0].s : 'rien'; Bc.rank -= 1;
      put(Bc, sStr + 30, 0, 60, 0); put(A, sStr + 30 - L2 + 0.1, 0, 66, 0); Rules.contact(G, ev(A, Bc, 15)); const q2 = R.inq[R.inq.length - 1]; if (q2) q2.t -= 3;
      Rules.judge(G); out.j10 = G.stewards.length > 1 ? G.stewards[1].res + ':' + G.stewards[1].s : 'rien';
      put(Bc, sStr + 30, 0, 60, 0); put(A, sStr + 30 - L2 + 0.1, 0, 64, 0); Rules.contact(G, ev(A, Bc, 4.5)); const q3 = R.inq[R.inq.length - 1]; if (q3) q3.t -= 3;
      Rules.judge(G); out.jLight = G.stewards.length > 2 ? G.stewards[2].res : 'rien';
      out.aPen = { S: A.penS, cpen: A.cpen };
      /* perte de contrôle jugée : rien si la victime a seulement perdu une place, 5 s si le choc est très fort */
      { const n0 = G.stewards.length, c0 = A.cpen; A.cpen = 0; A.pen = null;
        put(Bc, sStr + 30, -1, 60, 0); put(A, sStr + 30 - 1, 1.2, 55, -6); A.th = A.pj.th + 0.45; Rules.contact(G, ev(A, Bc, 7, true)); let q = R.inq[R.inq.length - 1]; if (q) { q.k0 = Bc.rank; q.t -= 3; } Bc.rank += 1; Rules.judge(G); Bc.rank -= 1;
        put(Bc, sStr + 30, -1, 60, 0); put(A, sStr + 30 - 1, 1.2, 55, -6); A.th = A.pj.th + 0.45; Rules.contact(G, ev(A, Bc, 15, true)); q = R.inq[R.inq.length - 1]; if (q) q.t -= 3; Rules.judge(G);
        out.lossJ = G.stewards.slice(n0).map((x) => x.why + ':' + x.res + (x.s ? ':' + x.s : '')).join(','); A.cpen = c0; A.penS = out.aPen.S; }
      /* récidive : 3e pénalité de contact = passage par les stands */
      put(Bc, sStr + 30, 0, 60, 0); put(A, sStr + 30 - L2 + 0.1, 0, 66, 0); Rules.contact(G, ev(A, Bc, 15)); const q4 = R.inq[R.inq.length - 1]; if (q4) q4.t -= 3; Rules.judge(G);
      out.third = A.pen ? A.pen.k : 'aucune'; A.pen = null;

      /* dépassement hors de la piste (routier) : place rendue = rien ; gardée 6 s = 5 s */
      { const p0 = G.penLog.length; A.pen = null; A._gb = null; Bc._gb = null; A.penS = 0;
        G.updateRanking(); const ra = A.rank, rb = Bc.rank, lo = Math.min(ra, rb);
        const setR = (x, y) => { A._rk = x; Bc._rk = y; A.rank = x; Bc.rank = y; };
        setR(lo + 1, lo); put(A, sStr + 30, Track.HW + 2, 60, 0); A._stw.off = G.time; setR(lo + 1, lo); A.rank = lo; Bc.rank = lo + 1;
        G.order[lo - 1] = A; G.order[lo] = Bc; const t0 = G.time;
        Rules.update(G, 1 / 60); out.gainSeen = !!A._gb;
        A.rank = lo + 1; Bc.rank = lo; G.order[lo - 1] = Bc; G.order[lo] = A; Rules.update(G, 1 / 60); out.gainBack = !A._gb && !G.penLog.slice(p0).some((e) => e.id === A.id);
        setR(lo + 1, lo); A.rank = lo; Bc.rank = lo + 1; G.order[lo - 1] = A; G.order[lo] = Bc; A._stw.off = G.time; Rules.update(G, 1 / 60);
        if (A._gb) A._gb.t -= 7; Rules.update(G, 1 / 60); out.gainKept = G.penLog.slice(p0).filter((e) => e.id === A.id).map((e) => e.why + ':' + (e.s || 0)).join(','); void t0;
        A._gb = null; A._rk = A.rank = ra; Bc._rk = Bc.rank = rb; G.updateRanking(); A.penS = 0; A.penF = 0; A.cpen = 0; }
      for (const c of away) c.absent = false;
      /* mécanique : arrivée avec pénalité, reclassement */
      const X = cars[3], Y = cars[4];
      X.finished = true; X.finishTime = 100; X.finishDist = Track.total * R.laps; X.penS = 10; X.penF = 0; X.penAdded = 0; X.finishPos = 1;
      Y.finished = true; Y.finishTime = 105; Y.finishDist = Track.total * R.laps; Y.penS = 0; Y.penF = 0; Y.penAdded = 0; Y.finishPos = 2;
      const keep = G.cars.map((c) => [c.finished, c.finishPos, c.finishTime, c.finishDist, c.penAdded]);
      for (const c of G.cars) if (c !== X && c !== Y) c.finished = false;
      Rules.finishPen(G, X); Rules.finishPen(G, Y); out.reclass = { X: X.finishPos, Y: Y.finishPos, xt: X.finishTime };
      G.cars.forEach((c, i) => { [c.finished, c.finishPos, c.finishTime, c.finishDist, c.penAdded] = keep[i]; }); X.finished = false; Y.finished = false; X.penAdded = 0;

      /* passage non fait : +30 s, pas de tour perdu ; donné trop tard : converti en 20 s */
      const Z = cars[5]; Z.pen = null; Z.penF = 0; const lap0 = Z.lapNo;
      const lapsKeep = R.laps; R.laps = Math.max(R.laps, Z.lapNo + 8);
      const r1 = Rules.penalize(G, Z, 'relay'); out.dtGiven = r1 ? r1.k + ':' + R.state + ':' + Rules.pits() : 'null:' + R.state; R.laps = lapsKeep;
      if (!Z.pen) return out;
      const dist0 = Z.dist; Z.pen.by = Z.lapNo - 1; Rules.update(G, 1 / 60); out.late = { pen: Z.pen ? Z.pen.k : null, F: Z.penF, dDist: Math.round(Z.dist - dist0) }; void lap0;
      const lapsSave = R.laps; R.laps = Z.lapNo + 1; Z.penF = 0; const r2 = Rules.penalize(G, Z, 'relay'); out.conv = r2 ? r2.k + ':' + r2.s : 'null'; R.laps = lapsSave; Z.penF = 0;
      out.skipS = Rules.skipS(G); out.laneLoss = +Rules.laneLoss(G).toFixed(1);
      out.noLapCode = !/dist -= Track\.total/.test(String(Rules.update));
      return out;
    });
    console.log('  ', JSON.stringify(B));
    ok('B1 · choc par l\'arrière : celle de derrière', B.rear === 'A:contact', B.rear);
    ok('B2 · coup de frein sans raison : celle de devant', B.brakeTest === 'B:brake', B.brakeTest);
    ok('B3 · freinage pour un virage : celle de derrière', B.cornerBrake === 'A:contact', B.cornerBrake + ' (virage à ' + B.need + ' m/s)');
    ok('B4 · changement de ligne : celle qui vient sur l\'autre', B.line === 'A:line', B.line);
    ok('B5 · porte refermée sur une voiture à sa hauteur', B.squeeze === 'B:squeeze', B.squeeze);
    ok('B6 · pas à sa hauteur : accident de course', B.notAlong === '-:race', B.notAlong);
    ok('B7 · côte à côte sans écart : accident de course', B.sideBySide === '-:race', B.sideBySide);
    ok('B8 · effet domino : pas de faute', B.domino === '-:domino', B.domino);
    ok('B9 · retour en piste : celle qui revient', B.rejoin === 'A:rejoin', B.rejoin);
    ok('B10 · voiture en tête-à-queue devant : accident de course', B.spunAhead === '-:race', B.spunAhead);
    ok('B10b · voiture qui dérive sur l\'autre : perte de contrôle', B.loss === 'A:loss', B.loss);
    ok('B10c · effet domino de côté : pas de faute', B.sideDomino === '-:domino', B.sideDomino);
    ok('B10d · perte de contrôle : rien pour une place perdue, 5 s pour un choc très fort', B.lossJ === 'loss:noted,loss:pen:5', B.lossJ);
    ok('B10e · dépassement hors de la piste : vu, place rendue = rien, gardée 6 s = 5 s', B.gainSeen && B.gainBack && B.gainKept === 'gain:5', JSON.stringify([B.gainSeen, B.gainBack, B.gainKept]));
    ok('B11 · place perdue : 5 s', B.j5 === 'pen:5', B.j5);
    ok('B12 · victime hors d\'usage ou choc de 14 m/s : 10 s', B.j10 === 'pen:10', B.j10);
    ok('B13 · simple touchette : rien', B.jLight === 'noted' || B.jLight === 'race', B.jLight);
    ok('B14 · récidive : 3e pénalité de contact = passage par les stands', B.third === 'dt', B.third);
    ok('B15 · pénalité ajoutée à l\'arrivée, reclassement', B.reclass && B.reclass.X === 2 && B.reclass.Y === 1 && B.reclass.xt === 110, JSON.stringify(B.reclass));
    ok('B16 · passage non fait : +30 s, aucun tour perdu', B.late && B.late.pen === null && B.late.F === 30 && B.late.dDist === 0, JSON.stringify(B.late));
    ok('B17 · donné à moins de 3 tours de la fin : 20 s', B.conv === 'f:20', B.conv);
    ok('B18 · plus de tour de pénalité dans le code de la direction de course', B.noLapCode);
  }
  /* ---------- C : en vraie course ---------- */
  if (!skip.includes('C')) {
    console.log('C · en vraie course : passage, stop-and-go, secondes purgées à l\'arrêt, place rendue, carte « REVOIR »');
    const C = await page.evaluate(() => {
      const N = window.NASDES, G = N.Game, AI = N.AI, out = {}, dt = 1 / 60;
      Save.quick.last.rules = 'full'; G.raceDiscId = 'gt'; G.trackOverride = 'road'; G.startRace(7); G.profile.opt.irep = 1;
      AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, dd) => AI.control(c, dd, G);
      const step = (n) => { for (let i = 0; i < n; i++) { G.update(dt); if (G.race.state === 'qualy' && G.qresOpen) Qualy.go(G); if (Replay.on.v) return false; } return true; };
      for (let i = 0; i < 60 * 120 && !(G.race.state === 'green' && !G.race.formation && !G.race.rolling && G.race.flag !== 'yellow' && G.time - G.race.greenTime > 25); i++) step(1);
      G.race.laps = Math.max(G.race.laps, 14);          // assez de tours pour tout voir
      /* place rendue par l'IA (en début de course, quand les voitures se suivent de près) : une voiture qui vient de passer celle de
         derrière hors de la piste la laisse repasser */
      const run = G.order.filter((c) => c !== G.player && !c.out && !c.gone && !c.pit && !c.absent && !c.pen);
      let W = null, V = null;
      for (let k = 0; k < 60 * 40 && !W; k++) {          // deux voitures qui se suivent de près (au plus 25 m)
        if (k % 15 === 0) for (let i = 0; i < run.length - 1 && !W; i++) { const a = run[i], b = run[i + 1], gp = Track.wrapDelta(a.pj.s, b.pj.s); if (gp > 3 && gp < 25 && b.rank === a.rank + 1 && !a.pit && !b.pit && !a.pen) { W = a; V = b; } }
        if (!W) step(1);
      }
      if (W) {
        const p0 = G.penLog.length, tg = G.time; W._gb = { o: V, t: tg, why: 'gain', cap: 0 }; let back = null;
        for (let k = 0; k < 60 * 7 && W._gb; k++) { step(1); if (W.rank > V.rank && back == null) back = G.time - tg; }
        out.give = { back: back != null ? +back.toFixed(1) : null, pen: G.penLog.slice(p0).filter((e) => e.id === W.id).map((e) => e.why).join(','), capLeft: W.capV || 0, hit: (G.stewards || []).filter((x) => x.t > Replay.abs - 8 && (x.a === V.id || x.b === V.id)).length };
      } else out.give = { none: run.length, gaps: run.slice(0, 8).map((c, i) => (run[i + 1] ? Math.round(Track.wrapDelta(c.pj.s, run[i + 1].pj.s)) + ':' + c.rank + '/' + run[i + 1].rank : '')).join(' '), state: G.race.state };

      const ai = G.order.filter((c) => c !== G.player && !c.out && !c.gone && !c.pit && !c.absent);
      const X = ai[3], Y = ai[6], Z = ai[9], Q = ai[12], ALL = [X, Y, Z, Q];
      /* temps au tour de chacun : la perte d'un passage ou d'un arrêt = ses tours avec stands moins la médiane de ses tours propres
         (la voie des stands passe la ligne : un arrêt touche deux tours) */
      const laps = new Map(); for (const c of ALL) laps.set(c, []);
      const watch = { X: { lane: 0, minV: 99, stop: 0 }, Y: { serv: 0, sg: false, tire0: null, tire1: null }, Z: { serv: 0, dur: 0, penS: 0 } };
      Rules.penalize(G, X, 'relay'); out.xPen = X.pen ? X.pen.k : null;
      Rules.penalize(G, Y, 'contact', { k: 'sg' }); out.yPen = Y.pen ? Y.pen.k : null; const yF = Y.fuel;
      Rules.penalize(G, Z, 'limits', { k: 10 }); out.zPenS = Z.penS;
      /* Z (10 s à purger) et Q (sans pénalité) s'arrêtent une fois, au tour suivant, sans autre raison : l'arrêt réel, pneus et plein */
      const forced = new Set(), PT = CFG.pit;
      const lap0 = new Map(ALL.map((c) => [c, c.lapNo])), tag = new Map();
      /* chrono d'un tronçon qui couvre toute la procédure (de 50 m avant la prise en charge à 250 m après la sortie de la voie) : bien moins
         bruité que le tour entier (trafic, erreurs ailleurs sur le tour) */
      const SA = PT.takeS - 50, SB = PT.endS + 250, seg = new Map(ALL.map((c) => [c, { on: false, t0: 0, pit: false, prev: Track.sSigned(c.pj.s), L: [] }]));
      for (let k = 0; k < 60 * 480; k++) {          // jusqu'à 8 min : en GT, un tour fait 75 à 80 s, et il faut des tronçons propres en plus de celui des stands
        if (!step(1)) { Replay.close && Replay.close(); }
        for (const c of [Z, Q]) { const ss = Track.sSigned(c.pj.s); if (!forced.has(c) && !c.pit && c.lapNo > lap0.get(c) - (laps.get(c).length ? 9 : 0) && laps.get(c).length >= 1 && ss >= PT.takeS && ss < PT.takeS + 70) { forced.add(c); G.startPit(c, ss); } }
        for (const [c, w] of [[X, watch.X], [Y, watch.Y]]) { const st = c.pit ? c.pit.stage + (c.pit.sg ? ':sg' : '') + (c.pit.pass ? ':dt' : '') : 'piste'; if (st !== w.st) { w.st = st; (w.ev || (w.ev = [])).push(Math.round(G.time) + ' ' + st + ' ' + Math.round(Track.sSigned(c.pj.s)) + ' pen=' + (c.pen ? c.pen.k + (c.pen.serving ? ':serving' : '') + (c.pen.stopped ? ':stopped' : '') : '-')); } }          // étapes de X (passage) et de Y (stop-and-go)
        if (Y.pit && Y.pit.stage === 'service' && watch.Y.tire0 == null) watch.Y.tire0 = Y.tire;
        if (Y.pit && Y.pit.stage === 'out' && watch.Y.tire1 == null) watch.Y.tire1 = Y.tire;
        for (const c of ALL) {
          const g = seg.get(c), ss = Track.sSigned(c.pj.s);
          if (!g.on && g.prev < SA && ss >= SA && ss - g.prev < 50) { g.on = true; g.t0 = G.time; g.pit = false; g.lane = false; }
          if (g.on && c.pit) { g.pit = true; if (c.pj.lat > Track.apronLat + 2) g.lane = true; }          // entrée manquée (voiture à côté) : ni tour propre, ni arrêt
          if (g.on && g.prev < SB && ss >= SB && ss - g.prev < 50) { g.on = false; g.L.push({ t: G.time - g.t0, pit: g.pit, lane: g.lane }); if (g.pit && !g.lane) forced.delete(c); }          // entrée manquée : elle retentera au tour suivant, comme en course
          g.prev = ss;
          if (c.lapNo !== lap0.get(c)) { laps.get(c).push({ t: c.lastLap, pit: !!tag.get(c) }); lap0.set(c, c.lapNo); tag.set(c, false); }
          if (c.pit) tag.set(c, true);
        }
        if (X.pit && X.pit.pass) { watch.X.lane += dt; watch.X.minV = Math.min(watch.X.minV, Math.hypot(X.vx, X.vz)); if (X.pit.stage === 'service') watch.X.stop++; }          // pendant le passage seulement (X peut ensuite faire un vrai arrêt, pour ses pneus ou son carburant)
        if (Y.pit && Y.pit.sg && Y.pit.stage === 'service') { watch.Y.serv += dt; watch.Y.sg = !!Y.pit.sg; }          // le stop-and-go seulement : Y peut ensuite faire un vrai arrêt, comme X
        if (Z.pit && Z.pit.stage === 'service') { watch.Z.serv += dt; watch.Z.dur = Z.pit.dur; watch.Z.penS = Z.pit.penS || 0; }
        if (G.race.state !== 'green') break;
        if (ALL.every((c) => seg.get(c).L.length >= 5 && seg.get(c).L.some((l) => l.lane))) break;
      }
      const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : NaN; };
      const loss = (c) => { const L = seg.get(c).L, clean = L.filter((l) => !l.pit).map((l) => l.t), pit = L.filter((l) => l.lane).map((l) => l.t), miss = L.filter((l) => l.pit && !l.lane).length;
        const lp = laps.get(c).filter((l) => isFinite(l.t)), lc = lp.filter((l) => !l.pit).map((l) => l.t).slice(1), lpit = lp.filter((l) => l.pit).map((l) => l.t);
        return { n: L.length, miss, med: +med(clean).toFixed(2), spread: clean.length ? +(Math.max(...clean) - Math.min(...clean)).toFixed(2) : null, pit: pit.map((t) => +t.toFixed(2)), loss: pit.length ? +(pit[0] - med(clean)).toFixed(1) : null,
          lapLoss: lpit.length ? +(lpit.reduce((s, t) => s + t, 0) - lpit.length * med(lc)).toFixed(1) : null }; };
      out.X = Object.assign(loss(X), { served: !X.pen, lane: +watch.X.lane.toFixed(1), minV: +watch.X.minV.toFixed(1), stopped: watch.X.stop > 0, ev: watch.X.ev });
      out.end = { t: Math.round(G.time), state: G.race.state, flag: G.race.flag, red: !!G.race.red, cars: ALL.map((c) => (c.out || c.gone ? 'hors course' : 'T' + c.lapNo)).join(' '), outs: ALL.filter((c) => c.out || c.gone).map((c) => ({ id: c.id, dmg: Math.round(c.dmg), stw: (G.stewards || []).filter((x) => x.a === c.id || x.b === c.id).map((x) => Math.round(x.t) + ' ' + x.a + '/' + x.b + ' ' + x.why + ' ' + x.res + ' ' + x.vn + ' ' + JSON.stringify(x.g)) })) };          // pourquoi la mesure s'est arrêtée
      out.Y = Object.assign(loss(Y), { served: !Y.pen, serv: +watch.Y.serv.toFixed(1), sg: watch.Y.sg, ev: watch.Y.ev, tire: [watch.Y.tire0, watch.Y.tire1].map((x) => (x == null ? null : +x.toFixed(3))), fuelSame: Math.abs((Y.fuel || 0) - (yF || 0)) < 3 });
      out.Q = loss(Q);
      out.Z = Object.assign(loss(Z), { serv: +watch.Z.serv.toFixed(1), dur: +watch.Z.dur.toFixed(1), penSAtStop: watch.Z.penS, penSLeft: Z.penS, tot: Z.penTot });
      out.LATE = Rules.LATE; out.skipS = Rules.skipS(G); out.laneLoss = +Rules.laneLoss(G).toFixed(1); out.base = CFG.pit.base;

      /* carte « REVOIR » : une décision des commissaires qui concerne le joueur, puis la touche T */
      const p = G.player, o = G.order.find((c) => c !== p && !c.out && !c.gone && !c.absent);
      Moments.steward(G, { t: Replay.abs - 1, a: o.id, b: p.id, why: 'contact', d: 'choc à l\'arrière de {v}', vn: 8, res: 'pen', s: 5, k: 5, lap: o.lapNo, me: true });
      step(2);
      const el = document.getElementById('hlAsk');
      out.ask = { asking: !!Moments.asking && Moments.asking.m.k === 'steward', cls: el ? el.className : '', txt: el ? el.textContent.slice(0, 90) : '' };
      return out;
    });
    const C2 = await page.evaluate(() => new Promise((res) => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyT', key: 't', bubbles: true })); setTimeout(() => res({ on: Replay.on.v, clips: Replay.P.clips ? Replay.P.clips.length : 0, focus: Replay.P.clips && Replay.P.clips[0] ? Replay.P.clips[0].focus : null }), 50); }));
    const C3 = await page.evaluate(() => { const G = NASDES.Game; let k = 0; while (Replay.on.v && k < 60 * 20) { G.update(1 / 60); k++; } return { closed: !Replay.on.v, state: G.race.state, k }; });
    console.log('  ', JSON.stringify(C), JSON.stringify(C2), JSON.stringify(C3));
    ok('C1 · passage par les stands fait, sans arrêt', C.X.served && !C.X.stopped, JSON.stringify({ lane: C.X.lane, minV: C.X.minV }));
    ok('C2 · un passage coûte moins que de l\'ignorer (+' + C.LATE.dt + ' s)', C.X.loss != null && C.X.loss > 3 && C.X.loss < C.LATE.dt, 'perte ' + C.X.loss + ' s (estimation ' + C.laneLoss + ' s)');
    ok('C3 · stop-and-go : 10 s à l\'arrêt, ni pneus ni carburant', C.Y.served && C.Y.sg && Math.abs(C.Y.serv - 10) < 0.6 && C.Y.tire[0] > 0 && C.Y.tire[1] >= C.Y.tire[0] - 1e-3 && C.Y.fuelSame, JSON.stringify({ serv: C.Y.serv, usure: C.Y.tire, fuel: C.Y.fuelSame }));
    ok('C4 · un stop-and-go coûte moins que de l\'ignorer (+' + C.LATE.sg + ' s)', C.Y.loss != null && C.Y.loss < C.LATE.sg, 'perte ' + C.Y.loss + ' s');
    ok('C5 · 10 s purgées à l\'arrêt, et une seule fois', C.Z.penSAtStop === 10 && C.Z.penSLeft === 0 && C.Z.serv >= 10 + C.base * 0.8, JSON.stringify({ serv: C.Z.serv, dur: C.Z.dur, left: C.Z.penSLeft }));
    ok('C6 · sauter une règle d\'arrêt ne fait jamais gagner de temps', C.Q.loss != null && C.skipS >= C.Q.loss, 'sanction ' + C.skipS + ' s contre un arrêt réel de ' + C.Q.loss + ' s (avec 10 s purgées : ' + C.Z.loss + ' s)');
    ok('C7 · l\'IA rend la place sans pénalité ni accrochage', C.give && C.give.back != null && !C.give.pen && !C.give.capLeft && !C.give.hit, JSON.stringify(C.give));
    ok('C8 · décision qui concerne le joueur : carte « REVOIR »', C.ask.asking && /\bon\b/.test(C.ask.cls) && /\bstw\b/.test(C.ask.cls), JSON.stringify(C.ask));
    ok('C9 · T ouvre le ralenti sur la victime, puis la course reprend', C2.on && C2.clips === 1 && C3.closed && C3.state === 'green', JSON.stringify([C2, C3]));
  }
  console.log(errs.length ? 'ERR ' + errs.slice(0, 3).join(' / ') : 'aucune erreur');
  if (errs.length) fails.push('erreurs');
  console.log(fails.length ? 'ÉCHECS : ' + fails.join(', ') : 'TOUT PASSE');
  await ctx.close(); await br.close(); L.close();
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

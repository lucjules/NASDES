'use strict';
/* =====================================================================
   Qualifications en direct, façon retransmission
   Remplace la séance de 3 tours (et l'élimination « un seul tour par partie ») de 15c-rules.js et 15o-rules2.js.
   - Chaque série a son format (Weekend.QPLAN, 15zze-weekend.js) : Q1 · Q2 · Q3 (monoplaces, électrique, karting),
     Q1 · Fast 12 · Fast 6 (IndyCar), Q1 · Hyperpole (GT, prototypes), deux manches d'un tour (ovales, terre), un tour lancé.
     En course rapide : le réglage « Format des qualifications ».
   - Chaque partie a son chrono : un tour commencé avant le drapeau compte. Tu fais autant de tours lancés que le temps le permet
     (un seul par manche sur ovale et sur terre). Audit 8 (lot A4) : dans les formats à tours libres (Q1 · Q2 · Q3, Fast 12, Hyperpole),
     les adversaires roulent sur la piste (tour de sortie, un ou deux tours lancés chronométrés comme les tiens, tour de rentrée) ;
     dans les formats d'un tour (ovales, terre), leurs tours tombent au fil de la manche, tirés de leur tour seul en piste (Qualy.solo).
   - Tour de classement télé (Classement.tower lit Qualy.board) : zone d'élimination, meilleur temps en violet, amélioration en vert.
   - Bandeau du haut : partie, chrono, tour en cours, secteurs violet (meilleur de tous), vert (ton meilleur), rouge (plus lent), écart
     avec le premier ; tour annulé si tu sors des limites de la piste (réglage « Limites de piste »).
   - Entre deux parties : l'écran des éliminés. Éliminé, ou PASSER sans temps en Q1 : la suite est simulée.
   - Écran final : le classement des qualifications, par partie ; quand la grille de la course est différente (course sprint à grille
     inversée, pénalités de grille), on le dit et on donne ta place de départ (avant : la grille inversée était montrée avec les temps
     des qualifications, sans explication).
   ===================================================================== */
{
  const G0 = Game, HOLD = 6;                                                     // s : écran entre deux parties
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const t3 = (t) => { if (!isFinite(t) || t <= 0) return '—'; const m = Math.floor(t / 60), s = t - m * 60; return (m ? m + ':' + (s < 10 ? '0' : '') : '') + s.toFixed(3); };
  const sgn = (d) => (d < 0 ? '−' : '+') + Math.abs(d).toFixed(3);
  const clk = (t) => { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  const sum = (a, n) => { let s = 0; for (let i = 0; i < n; i++) s += a[i]; return s; };
  const setT = (el, v) => { if (el && el._v !== v) { el._v = v; el.textContent = v; } };
  const setC = (el, v) => { if (el && el._c !== v) { el._c = v; el.className = v; } };

  /* format de la séance : celui de la séance du week-end (carrière), sinon le réglage de la course rapide
     (0 un tour · 1 deux manches · 2 élimination · 3 format de la série) */
  function code(G) {
    const cr = G.mode === 'career' && !G.special ? G.career : null;
    if (cr && Weekend.on(cr)) { const s = G.wkQ != null ? Weekend.prog(cr)[G.wkQ] : null; return Weekend.qCode(s ? s.f : Weekend.qualyCode(cr.cat)); }
    const o = Save.opt.qualyFmt | 0;
    return o === 3 ? Weekend.qCode(Weekend.qualyCode(G.curDisc ? G.curDisc.id : 'stock')) : ['one', 'two', 'ko'][o] || 'one';
  }
  /* les parties : nom et nombre de qualifiés (0 : la dernière) ; un plateau trop petit en a moins */
  function plan(cd, n) {
    const names = Weekend.QPLAN[cd] || Weekend.QPLAN.one, keeps = Weekend.qKeeps(cd, n), segs = []; let size = n;
    for (let k = 0; k < names.length; k++) {
      const kp = k < names.length - 1 ? keeps[k] : 0; segs.push({ name: T(names[k]), keep: 0 });
      if (!(kp >= 1 && kp < size)) break;
      segs[k].keep = kp; size = kp;
    }
    return segs;
  }
  const tOf = (Q, c) => { const b = Q.best.get(c); return b ? b.t : Infinity; };
  /* ta place : dans la partie en cours (si tu as un temps), ou dans celle qui vient de finir (écran entre deux parties) ; 0 : aucune */
  const myPos = (Q, p) => (Q.phase === 'break' && Q.res.length ? Q.res[Q.res.length - 1].order.indexOf(p) + 1 : Q.pool.includes(p) && Q.best.has(p) ? rank(Q).indexOf(p) + 1 : 0);
  /* classement de la partie en cours : meilleur tour ; sans temps, l'ordre de la partie précédente (la grille pour la Q1) */
  function rank(Q) {
    return Q.pool.slice().sort((a, b) => { const x = tOf(Q, a), y = tOf(Q, b); if (x !== y) return x < y ? -1 : 1; return (Q.prev.get(a) || 0) - (Q.prev.get(b) || 0); });
  }
  /* placer le joueur au début de son tour de sortie (à 35 % de la ligne, lancé) ou à l'arrêt (entre deux parties) */
  /* départ lancé sûr : au début de la plus longue ligne droite entre 45 % et 20 % du tour avant la ligne, à une vitesse que la suite
     permet (profil de vitesse de la piste, avec de la marge). Avant : toujours à 35 % du tour, lancé à 60 % de la vitesse maximale,
     parfois juste avant un virage serré : sans réflexe immédiat, droit dans le mur. */
  let flyMemo = null;          // (placeMe est rappelé à chaque image pendant la pause entre deux parties : calculé une fois par piste et par voiture)
  function flyStart(p) {
    const key = Track.id + ':' + Track.total + ':' + Phys.mode + ':' + [p.P.vMax, p.P.accel, p.P.brake, p.P.grip, p.P.aero].join(':');
    if (flyMemo && flyMemo.key === key) return flyMemo;
    const L = Track.total, K = 1 / 350; let s0 = Track.wrap(-L * 0.35), best = -1;
    for (let x = 0.45; x >= 0.2 - 1e-9; x -= 0.01) {
      const s = Track.wrap(-L * x); let len = 0;
      while (len < 400 && Math.abs(Track.curvAt(s + len)) < K) len += 5;
      if (len > best + 20) { best = len; s0 = s; }
    }
    for (let k = 0; k < 20 && Math.abs(Track.curvAt(s0)) > 1 / 5000; k++) s0 = Track.wrap(s0 + 5);          // audit 8, lot C : la sortie du virage d'avant est raccordée (la courbure y descend peu à peu) ; on part là où la ligne droite commence vraiment, sinon la voiture lâchée sans commande file tout droit pendant que la piste tourne encore de quelques degrés
    let v = p.P.vMax * 0.6;
    try {
      Line.ensure(); const o = {}; Line.lapTime(p.P, 'center', 0.85, o);
      if (o.V && o.ds) { const n = o.V.length; let m = Infinity; for (let d = 0; d <= 160; d += o.ds) { const i = ((Math.floor((s0 + d) / o.ds) % n) + n) % n; m = Math.min(m, o.V[i]); } if (isFinite(m) && m > 5) v = Math.min(v, 0.75 * m); }
    } catch (e) { /* profil indisponible : l'ancienne vitesse */ }
    flyMemo = { key, s: s0, v: Math.max(8, v) }; return flyMemo;
  }
  function placeMe(G, moving) {
    const p = G.player, fs = flyStart(p), s0 = fs.s, f = Track.frame(s0, {});
    p.place(s0, 2); p.dist = s0 - Track.total; p.prevS = p.pj.s; p.lapIdx = -1;
    if (moving) { const v0 = fs.v; p.vx = Math.sin(f.th) * v0; p.vz = Math.cos(f.th) * v0; }
  }

  /* ---------- les tours des adversaires d'une partie ----------
     Modèle (formats d'un tour, parties simulées, et repli des tours qui n'ont pas pu se faire en piste) : chacun, un ou deux tours lancés
     (ovale : un seul, l'un après l'autre) ; temps = son tour seul en piste (Qualy.solo : son pilote, sa voiture, ce circuit), ± 0,4 %,
     une faute de temps en temps ; secteurs = parts du tour de référence.
     Audit 8 (lot A4) : avant, le temps venait d'une formule, référence × (1 + 0,045 × (1 − talent)) / rythme : 4,1 à 4,5 % de la pole au
     dernier, la voiture ne comptait pas, et le niveau de difficulté était compté deux fois (déjà dans la référence, puis divisé) */
  function modelLap(Q, c, s0, rng) {
    let lap = Qualy.solo(G0, c).t * (1 + 0.0015 + (rng() - 0.5) * 0.008 - 0.001 * s0 / Q.D);
    if (rng() < 0.07) lap *= 1.01 + 0.02 * rng();                                       // une faute
    const e = Q.split.map((f) => f * (1 + (rng() - 0.5) * 0.012)), se = e[0] + e[1] + e[2];
    return { s0, at: s0 + lap, c, t: lap, sec: e.map((x) => lap * x / se) };
  }
  const segRng = (G, Q, k) => mulberry32((((G.seed || 1) ^ k) + (Q.seg + 1) * 7919) >>> 0 || 1);
  function genLaps(G, Q) {
    const rng = segRng(G, Q, 0x2f6b), D = Q.D, one = Q.laps === 1, ev = [];
    const ai = Q.pool.filter((c) => c !== G.player);
    if (one) for (let i = ai.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [ai[i], ai[j]] = [ai[j], ai[i]]; }          // ordre de passage tiré au sort
    ai.forEach((c, i) => {
      const starts = one ? [D * (0.04 + 0.9 * (i + 0.8 * rng()) / Math.max(1, ai.length))] : rng() < 0.15 ? [D * (0.55 + 0.4 * rng())] : [D * (0.04 + 0.36 * rng()), D * (0.55 + 0.42 * rng())];
      for (const s0 of starts) ev.push(modelLap(Q, c, s0, rng));
    });
    return ev.sort((a, b) => a.at - b.at);
  }

  /* ---------- audit 8 (lot A4) : les IA en piste ----------
     Formats à tours libres : chaque IA sort une fois par partie, à un moment tiré au sort (la plupart dans la première moitié, 15 % en
     fin de partie), pour un ou deux tours lancés d'affilée. Elle entre en piste au début de ton tour de sortie (ou jusqu'à 240 à 400 m
     plus tôt), là où il y a de la place, jamais près de toi ; tour de sortie et tour de rentrée au ralenti, en s'écartant quand une voiture lancée
     arrive (à 160 m) ; ses tours lancés sont chronométrés comme les tiens (secteurs, limites de piste) et tombent en direct. Elle
     rentre au stand (disparaît) au tiers du tour de rentrée. Réservoir à moitié et pneus neufs, comme pour son tour seul en piste. */
  const FLY = new Set(['lap']);
  function planRuns(G, Q) {
    const rng = segRng(G, Q, 0x6a1d); Q.runs = new Map();
    for (const c of Q.pool) {
      if (c === G.player || !c.ai) continue;
      const late = rng() < 0.15, ls = Q.D * (late ? 0.6 + 0.3 * rng() : 0.05 + 0.55 * rng());
      Q.runs.set(c, { ph: 'wait', at: Math.max(0.5, ls - 0.45 * Q.ref), laps: rng() < 0.7 ? 2 : 1, n: 0, base: 0, lap0: 0, sec: [], bad: false, offT: 0, stuck: 0, in0: 0, k: 0.996 + 0.006 * rng() });
    }
  }
  /* place libre pour entrer : personne de 100 m derrière à 50 m devant (250 m derrière pour une voiture lancée ; moins sur un circuit
     court), et pas sous tes yeux : loin devant toi (le quart du tour, de 90 à 300 m) ou au moins 60 m derrière toi */
  function freeAt(G, Q, c, s) {
    const L = Track.total, far = clamp(0.22 * L, 90, 300);
    for (const o of G.cars) {
      if (o === c || o.gone) continue;
      const d = Track.wrapDelta(o.pj.s, s);
      if (o === G.player) { if (d > -far && d < 60) return false; continue; }          // devant toi : hors de vue ; derrière toi : 60 m suffisent (dans les rétroviseurs)
      const r = Q.runs.get(o), fly = r && FLY.has(r.ph);
      if (d > -(fly ? Math.min(250, 0.12 * L) : Math.min(100, 0.07 * L)) && d < Math.min(50, 0.04 * L)) return false;          // circuit court (karting) : espaces au prorata du tour
    }
    return true;
  }
  function enter(G, Q, c, r, s) {
    const f = Track.frame(s, {}), fs = flyStart(G.player), Ls = Line.ready ? Line.latAt(s) : 0, lat = clamp(-Math.sign(Ls || 1) * (Track.HW - 3), -(Track.HW - 3), Track.HW - 3);
    c.resetDamage(); c.gone = false; c.group.visible = true; c.capV = 0; c.restartLat = null; c.pit = null; c.hold = false; c.finished = false;
    c.fuel = FUEL.tank * 0.5; c.tire = 0; c.tt = COMP[c.comp] ? COMP[c.comp].topt : c.tt;
    c.place(s, lat); c.dist = s - Track.total; c.prevS = c.pj.s; c.lapIdx = -1;
    const v0 = 0.85 * fs.v; c.vx = Math.sin(f.th) * v0; c.vz = Math.cos(f.th) * v0;
    const a = c.ai; a.qRun = 'out'; a.lapK = 0.92; a.mode = 'follow'; a.passTarget = null; a.inc = false; a.rj = false; a.rec = false; a.lw = 0; a.lsS = null; a.lat = lat;
    r.ph = 'out'; r.stuck = 0;
  }
  function leave(c, r) {
    c.resetDamage(); c.gone = true; c.group.visible = false; c.restartLat = null; c.vx = c.vz = 0; c.thr = c.brk = c.steer = 0;
    if (c.ai) { c.ai.qRun = null; c.ai.lapK = 1; }
    r.ph = 'done';
  }
  function toIn(c, r) { r.ph = 'in'; r.in0 = c.dist; if (c.ai) { c.ai.qRun = 'in'; c.ai.lapK = 0.8; } }
  /* tour lent : une voiture lancée (ou toi, en tour chronométré) arrive dans les 160 m : on s'écarte, côté opposé à la trajectoire */
  function giveWay(G, Q, c, r) {
    let fl = false;
    for (const o of G.cars) {
      if (o === c || o.gone) continue;
      const fly = o === G.player ? Q.phase === 'lap' : FLY.has((Q.runs.get(o) || {}).ph);
      if (!fly) continue;
      const d = Track.wrapDelta(c.pj.s, o.pj.s); if (d > 0 && d < 160) { fl = true; break; }
    }
    const slow = r.ph === 'out' ? 0.92 : 0.8;
    if (fl) { const Ls = Line.ready ? Line.latAt(c.pj.s) : 0; if (c.restartLat == null) c.restartLat = -Math.sign(Ls || c.pj.lat || 1) * (Track.HW - 3); c.ai.lapK = Math.min(slow, 0.85); }
    else { c.restartLat = null; c.ai.lapK = slow; }
  }
  function runs(G, Q, dt) {
    const L = Track.total, o = Save.opt, lim = o.limits && !G.noPen && Track.def.apronOuter > 0 && !Track.dirt;
    for (const [c, r] of Q.runs) {
      if (r.ph === 'done') continue;
      if (r.ph === 'wait') {
        if (Q.clock < r.at) continue;
        if (Q.clock > Q.D - 0.25 * Q.ref) { r.ph = 'done'; r.miss = true; continue; }          // trop tard : son tour viendra du modèle
        const fs = flyStart(G.player);
        for (let back = 0; back <= Math.max(240, Math.min(400, 0.45 * L)); back += 40) { const s = Track.wrap(fs.s - back); if (freeAt(G, Q, c, s)) { enter(G, Q, c, r, s); break; } }
        continue;
      }
      const d = c.dist, v = Math.max(1, Math.hypot(c.vx, c.vz));
      r.stuck = v < 3 ? r.stuck + dt : 0;
      if (c.out || r.stuck > 6) { if (r.ph === 'lap') r.cut = true; leave(c, r); continue; }          // voiture hors d'usage, ou arrêtée : fin de la sortie
      if (r.ph === 'out' && d >= 0) {
        const tc = Q.clock - d / v;
        if (tc >= Q.D) toIn(c, r);
        else { r.ph = 'lap'; r.lap0 = tc; r.base = 0; r.sec = []; r.bad = false; r.offT = 0; c.restartLat = null; c.ai.qRun = 'lap'; c.ai.lapK = r.k; }
      }
      if (r.ph === 'lap') {
        const x = d - r.base, k = Math.min(3, Math.floor(x * 3 / L));
        while (r.sec.length < k) { const j = r.sec.length, tc = Q.clock - (x - (j + 1) * L / 3) / v; r.sec.push(tc - r.lap0 - sum(r.sec, j)); }
        if (x >= L) {
          const t = sum(r.sec, 3), tEnd = r.lap0 + t; r.n++;
          if (!r.bad) applyLap(Q, { c, t, sec: r.sec.slice() }, true);
          if (r.n >= r.laps || tEnd >= Q.D) toIn(c, r);
          else { r.base += L; r.lap0 = tEnd; r.sec = []; r.bad = false; r.offT = 0; }
        } else if (lim && !r.bad) {          // limites de piste : la même règle que pour toi
          r.offT = Math.abs(c.pj.lat) > Track.HW + 1.1 && v > 22 ? r.offT + dt : 0;
          if (r.offT > 0.3) r.bad = true;
        }
      }
      if (r.ph === 'in' && d - r.in0 > 0.35 * L) {
        leave(c, r);
        /* tour gâché (limites de piste, faute, trafic) : plus de 2,5 % du meilleur temps de la séance, ou aucun temps ; s'il reste de quoi
           faire un tour de sortie et un tour lancé avant le drapeau, elle ressort une fois, quelques secondes plus tard */
        const b = Q.best.get(c);
        if (!r.again && (!b || b.t > 1.025 * Q.obLap) && Q.clock + 3 + 0.5 * Q.ref < Q.D) { r.again = 1; r.ph = 'wait'; r.at = Q.clock + 3; r.laps = r.n + 1; }
        continue;
      }
      if (r.ph === 'out' || r.ph === 'in') giveWay(G, Q, c, r);
    }
  }
  /* fin de partie : les IA rentrent ; un tour lancé en cours ou pas encore fait (partie finie plus tôt, PASSER), une sortie manquée ou
     gâchée (place jamais libre, voiture accidentée, limites de piste) reçoivent un temps du modèle : personne ne reste sans temps à cause
     d'un aléa de la simulation */
  function closeRuns(G, Q) {
    if (!Q.runs) return;
    const rng = segRng(G, Q, 0x3c91), ex = [];
    for (const [c, r] of Q.runs) {
      const left = r.ph === 'wait' || r.ph === 'out' || r.ph === 'lap' ? Math.max(1, r.laps - r.n) : !Q.best.has(c) ? 1 : 0;
      if (r.ph !== 'done') leave(c, r);
      for (let k = 0; k < left; k++) ex.push(modelLap(Q, c, Q.D * (0.3 + 0.6 * rng()), rng));
    }
    for (const e of ex) applyLap(Q, e, false);
    Q.runs = null;
  }
  /* une partie commence (sans le joueur s'il est éliminé : simulée) */
  function openSeg(G, k) {
    const Q = G.qualy; Q.seg = k; Q.clock = 0; Q.D = Q.ref * (Q.laps === 1 ? 1.7 : k === 0 ? 2.4 : 2.2);
    Q.best = new Map(); Q.evI = 0; Q.flash = new Map(); Q.runs = null;
    if (Q.phys && Q.pool.includes(G.player)) { Q.ev = []; planRuns(G, Q); } else Q.ev = genLaps(G, Q);          // lot A4 : en piste, ou simulée
  }
  function applyLap(Q, e, live) {
    const b = Q.best.get(e.c), better = !b || e.t < b.t, ob = e.t < Q.obLap;
    for (let k = 0; k < 3; k++) if (e.sec[k] < Q.ob[k]) Q.ob[k] = e.sec[k];
    if (better) Q.best.set(e.c, { t: e.t, sec: e.sec });
    if (ob) { Q.obLap = e.t; Q.obBest = { t: e.t, sec: e.sec }; }
    if (live && better) Q.flash.set(e.c, { cls: ob ? 'ob' : 'pb', until: Q.clock + 4 });
  }
  const reveal = (Q, upTo, live) => { while (Q.evI < Q.ev.length && Q.ev[Q.evI].at <= upTo) applyLap(Q, Q.ev[Q.evI++], live); };
  /* fin de partie : tous les tours partis avant le drapeau sont connus ; les derniers sont éliminés */
  function closeSeg(G) {
    const Q = G.qualy; reveal(Q, Infinity, false); closeRuns(G, Q);
    const S = Q.segs[Q.seg], order = rank(Q), times = new Map(order.map((c) => [c, tOf(Q, c)]));
    Q.res.push({ seg: Q.seg, order, times });
    Q.prev = new Map(order.map((c, i) => [c, i]));
    if (!S.keep) { Q.pool = order; return null; }
    const out = order.slice(S.keep); Q.outs.push({ seg: Q.seg, cars: out, times }); Q.pool = order.slice(0, S.keep);
    return out;
  }
  /* parties restantes, sans le joueur (éliminé, ou qualifications passées) */
  function simRest(G) {
    const Q = G.qualy;
    while (Q.segs[Q.seg].keep && Q.seg < Q.segs.length - 1) { openSeg(G, Q.seg + 1); closeSeg(G); }
  }

  /* ---------- la séance ---------- */
  function start(G) {
    const R = G.race, p = G.player; R.state = 'qualy'; R.t = 0;
    const saved = G.cars.map((c) => c.gone), pool = G.cars.filter((c, i) => !c.absent && !saved[i]), cd = code(G);
    G.qualyGrid = null; G.qualyNote = ''; G.qualyInfo = null;
    const Q = G.qualy = { phase: 'out', t: 0, time: 0, saved, keep: { fuel: p.fuel, tire: p.tire, tt: p.tt }, code: cd, segs: plan(cd, pool.length), laps: Weekend.QLAPS[cd] || 0,
      ref: Qualy.reference(G), split: Qualy.split(G), pool, prev: new Map(pool.slice().sort((a, b) => a.rank - b.rank).map((c, i) => [c, i])),
      outs: [], res: [], ob: [Infinity, Infinity, Infinity], obLap: Infinity, obBest: null, pb: [Infinity, Infinity, Infinity], seg: 0, clock: 0, me: null };
    /* lot A4 : les IA roulent dans les formats à tours libres. Pendant la séance, le hasard de la course est mis de côté (la séance a le
       sien : la course reste la même quelle que soit la durée de tes qualifications), ainsi que les statistiques de la course ; carburant,
       pneus et énergie des IA sont rendus à la fin */
    Q.phys = !Q.laps && !Track.dirt; Q.rng0 = G.rng; G.rng = mulberry32((((G.seed || 1) ^ 0x51a7e) >>> 0) || 1);
    Q.stats0 = Object.assign({}, G.stats, G.stats.mk ? { mk: Object.assign({}, G.stats.mk) } : {});
    Q.aiKeep = new Map(); for (const c of G.cars) if (c !== p && c.ai) Q.aiKeep.set(c, { fuel: c.fuel, tire: c.tire, tt: c.tt, comp: c.comp, energy: c.energy });
    for (const c of G.cars) if (c !== p) { c.gone = true; c.group.visible = false; }
    if (!Q.phys) for (const c of pool) if (c !== p) Qualy.solo(G, c);          // tours seuls en piste calculés d'un coup, avant la séance (≈ 30 ms chacun, gardés en mémoire)
    startSeg(G, 0);
    $('qualy').classList.add('on');
    render(G);
  }
  function startSeg(G, k) {
    const Q = G.qualy, p = G.player;
    openSeg(G, k); Q.phase = 'out';
    Q.me = { n: 0, base: 0, lap0: 0, cur: 0, sec: [], cls: [], bad: false, offT: 0, delta: null, info: '' };
    Object.assign(p, Q.keep); p.resetDamage(); placeMe(G, true); ChaseCam.snap();
    G.flagBanner = { txt: Q.segs.length > 1 ? Q.segs[k].name : 'QUALIFICATIONS', cls: 'fin', until: G.time + 2 };
    showBreak(G, null);
  }
  /* temps de référence pour l'écart : le premier de la partie (toi, si c'est toi : ton meilleur tour) ; personne encore : le meilleur de la séance */
  const leader = (Q) => { let b = null; for (const v of Q.best.values()) if (!b || v.t < b.t) b = v; return b || Q.obBest || null; };
  function onSector(G, k, v) {
    const Q = G.qualy, me = Q.me, ref = leader(Q);
    me.sec[k] = v;
    me.cls[k] = me.bad ? 'bad' : v < Q.ob[k] ? 'ob' : v < Q.pb[k] ? 'pb' : 'sl';
    if (!me.bad) { if (v < Q.ob[k]) { Q.ob[k] = v; Sound.beep(1175, 0.08, 0.08); } if (v < Q.pb[k]) Q.pb[k] = v; }
    me.delta = ref && !me.bad ? sum(me.sec, k + 1) - sum(ref.sec, k + 1) : null;
  }
  function onLap(G, t) {
    const Q = G.qualy, me = Q.me, p = G.player; me.n++;
    me.last = { sec: me.sec.slice(), cls: me.cls.slice(), bad: me.bad };
    if (me.bad) { me.info = T('TOUR ANNULÉ'); G.toast(T('Tour annulé : limites de piste ({t})', { t: t3(t) }), 2600); return; }
    const b = Q.best.get(p), better = !b || t < b.t, ob = t < Q.obLap;
    if (better) { Q.best.set(p, { t, sec: me.sec.slice() }); Q.flash.set(p, { cls: ob ? 'ob' : 'pb', until: Q.clock + 4 }); }
    if (ob) { Q.obLap = t; Q.obBest = { t, sec: me.sec.slice() }; }
    const pos = rank(Q).indexOf(p) + 1, keep = Q.segs[Q.seg].keep;
    me.info = 'P' + pos;
    if (better) G.flagBanner = { txt: ob ? 'MEILLEUR TEMPS' : 'P' + pos, cls: ob ? 'fl' : 'go', until: G.time + 2 };          // bandeau court ; le détail dans le message
    G.toast(!better ? T('{t} : pas d\'amélioration', { t: t3(t) }) : keep ? (pos <= keep ? T('{t} · P{n} : provisoirement qualifié pour la {s}', { t: t3(t), n: pos, s: Q.segs[Q.seg + 1].name }) : T('{t} · P{n} : dans la zone d\'élimination (les {k} premiers passent)', { t: t3(t), n: pos, k: keep })) : T('{t} · P{n}', { t: t3(t), n: pos }), 2600);
  }
  /* ton chrono : tour de sortie, tours lancés, secteurs (tiers de la distance du tour), limites de piste */
  function timing(G, dt) {
    const Q = G.qualy, me = Q.me, p = G.player, L = Track.total, d = p.dist, v = Math.max(1, Math.hypot(p.vx, p.vz));
    if (Q.phase === 'out') {
      if (d >= 0) {
        const tc = Q.clock - d / v;
        if (tc >= Q.D || (Q.laps && me.n >= Q.laps)) { Q.phase = 'in'; return; }
        Q.phase = 'lap'; me.base = 0; me.lap0 = tc; me.sec = []; me.cls = []; me.bad = false; me.offT = 0; me.delta = null;
      } else if (Q.clock >= Q.D) { Q.phase = 'in'; return; }                    // drapeau tombé pendant le tour de sortie
    }
    if (Q.phase !== 'lap') return;
    const x = d - me.base; me.cur = Q.clock - me.lap0; Q.time = me.cur;
    const k = Math.min(3, Math.floor(x * 3 / L));
    while (me.sec.length < k) { const j = me.sec.length, tc = Q.clock - (x - (j + 1) * L / 3) / v; onSector(G, j, tc - me.lap0 - sum(me.sec, j)); }
    if (x >= L) {
      const tEnd = me.lap0 + sum(me.sec, 3); onLap(G, sum(me.sec, 3));
      if (tEnd >= Q.D || (Q.laps && me.n >= Q.laps)) { Q.phase = 'in'; return; }
      me.base += L; me.lap0 = tEnd; me.sec = []; me.cls = []; me.bad = false; me.offT = 0; me.delta = null;
      return;
    }
    // limites de piste (même règle qu'en course, js/15o-rules2.js) : sortie franche de plus de 0,3 s → tour annulé
    const o = Save.opt;
    if (!me.bad && o.limits && !G.noPen && Track.def.apronOuter > 0 && !Track.dirt) {
      const off = Math.abs(p.pj.lat) > Track.HW + 1.1 && v > 22;
      me.offT = off ? me.offT + dt : 0;
      if (me.offT > 0.3) { me.bad = true; me.delta = null; G.toast(T('Limites de piste : ce tour ne comptera pas'), 2200); }
    }
  }
  function update(G, dt) {
    const Q = G.qualy; if (!Q || Q.phase === 'over') return;
    Q.t += dt;
    if (Q.phase === 'break') { placeMe(G, false); Q.brk -= dt; tickBreak(G); if (Q.brk <= 0) cont(G); render(G); return; }
    Q.clock += dt;
    timing(G, dt);
    if (Q.runs) runs(G, Q, dt);
    reveal(Q, Q.clock, true);
    if (G.player.out || (Q.phase === 'lap' && Q.clock > Q.D + Q.ref * 2.5)) Q.phase = 'in';          // voiture hors d'usage, ou tour qui n'en finit pas
    if (Q.phase === 'in') endSeg(G);
    render(G);
  }
  /* fin de ta partie (drapeau, ou PASSER) : le reste de la partie défile, puis l'écran des éliminés */
  function endSeg(G) {
    const Q = G.qualy, p = G.player, last = Q.seg >= Q.segs.length - 1 || !Q.segs[Q.seg].keep;
    const out = closeSeg(G);
    if (last) { closeAll(G, false); return; }
    Q.elim = out.includes(p) ? Q.seg : null;          // éliminé : la suite est simulée après l'écran (cont)
    Q.phase = 'break'; Q.brk = HOLD; placeMe(G, false); ChaseCam.snap();
    showBreak(G, out);
  }
  function cont(G) {
    const Q = G.qualy; if (!Q || Q.phase !== 'break') return;
    if (Q.elim != null) { simRest(G); closeAll(G, false); } else startSeg(G, Q.seg + 1);
  }
  /* PASSER : sans aucun temps en Q1, toutes les qualifications sont passées (ancienne règle : place choisie dans le menu, sinon au milieu) ;
     sinon, la partie en cours se termine (tu gardes ton meilleur temps ; sans temps, tu pars dernier de la partie) */
  function skip(G) {
    const Q = G.qualy; if (!Q || Q.phase === 'over') return;
    if (Q.phase === 'break') { cont(G); return; }
    const p = G.player;
    if (Q.seg === 0 && !Q.best.has(p)) { Q.pool = Q.pool.filter((c) => c !== p); Q.skipped = true; closeSeg(G); simRest(G); closeAll(G, true); return; }
    endSeg(G);
  }

  /* ---------- résultat ---------- */
  function closeAll(G, skipped) {
    const Q = G.qualy; if (!Q || Q.phase === 'over') return; Q.phase = 'over';
    const p = G.player;
    if (Q.runs) closeRuns(G, Q);
    if (Q.aiKeep) for (const [c, k] of Q.aiKeep) { c.resetDamage(); Object.assign(c, k); c.capV = 0; c.restartLat = null; c.pit = null; c.hold = false; if (c.ai) { c.ai.qRun = null; c.ai.lapK = 1; } }          // lot A4
    if (Q.rng0) G.rng = Q.rng0; if (Q.stats0) G.stats = Q.stats0;
    G.cars.forEach((c, i) => { c.gone = Q.saved[i]; c.group.visible = !c.gone; }); Object.assign(p, Q.keep); p.resetDamage();
    const fin = Q.res[Q.res.length - 1], rows = fin.order.map((c) => ({ c, t: fin.times.get(c), seg: fin.seg }));
    for (let i = Q.outs.length - 1; i >= 0; i--) { const o = Q.outs[i]; for (const c of o.cars) rows.push({ c, t: o.times.get(c), seg: o.seg }); }
    if (skipped) {          // pas de chrono : en course rapide, la place choisie dans le menu ; sinon une place au milieu de la grille
      const qs = G.mode === 'quick' && !G.special && Save.quick && Save.quick.last ? Save.quick.last.start | 0 : -1;
      const slot = qs > 0 ? qs - 1 : qs === 0 ? rows.length : Math.round(CFG.race.playerSlot * (rows.length + 1) / 22);
      rows.splice(Math.min(rows.length, Math.max(0, slot)), 0, { c: p, t: Infinity, seg: -1 });
    }
    G.qualyRes = rows.map((o, i) => ({ id: o.c.id, name: o.c.name, num: o.c.num, t: o.t, pos: i + 1, seg: o.seg, segName: o.seg >= 0 && Q.segs.length > 1 ? Q.segs[o.seg].name : '' }));
    G.qualyInfo = { code: Q.code, segs: Q.segs.map((s) => s.name), last: Q.segs.length - 1 };
    Rules.regrid(G, rows.map((o) => o.c));
    $('qualy').classList.remove('on'); showBreak(G, null);
    Qualy.showResults(G, skipped);
    if (!skipped && Qualy.parcFerme) Qualy.parcFerme(G);
  }
  function showResults(G, skipped) {
    if (G.wkQ != null && G.mode === 'career') Weekend.afterQualy(G);          // R4 : grille du week-end (séances simulées ensuite, grille inversée, pénalités)
    const rows = G.qualyRes, me = rows.find((r) => r.id === 0), info = G.qualyInfo || { segs: [], last: 0 };
    const grid = G.qualyGrid, gpos = grid ? new Map(grid.map((id, k) => [id, k + 1])) : null, differs = !!grid && grid.some((id, k) => !rows[k] || rows[k].id !== id);
    const pole = rows[0], segOf = (r) => (r.seg != null ? r.seg : info.last);
    let h = '<div class="qrow head"><b>' + T('CLASSEMENT') + '</b><span>' + (skipped || !me || !isFinite(me.t) ? T('qualifications passées') : T('ta place : P{n} · {t}', { n: me.pos, t: t3(me.t) })) + '</span></div>';
    if (differs) h += '<div class="qnote">' + esc(G.qualyNote || T('La grille de la course n\'est pas l\'ordre des qualifications.')) + ' <b>' + T('Tu pars P{n}.', { n: gpos.get(0) }) + '</b></div>';
    const said = new Set();
    rows.forEach((r) => {
      const s = segOf(r);
      if (info.segs.length > 1 && !said.has(s) && s >= 0 && s < info.last) { said.add(s); h += '<div class="qsep">' + T('Éliminés en {s}', { s: info.segs[s] }) + '</div>'; }
      const gap = s === info.last && r !== pole && isFinite(r.t) && isFinite(pole.t) ? '+' + (r.t - pole.t).toFixed(3) : '';
      h += '<div class="qrow' + (r.id === 0 ? ' me' : '') + (r === pole && isFinite(r.t) ? ' pole' : '') + '"><b>' + r.pos + '</b><span>#' + r.num + ' ' + esc(r.id === 0 ? T('Toi') : r.name) + '</span>' +
        '<em>' + (isFinite(r.t) ? t3(r.t) : '—') + '</em><small class="gp">' + gap + '</small>' + (differs ? '<small class="gr">' + T('grille') + ' ' + (gpos.get(r.id) || '—') + '</small>' : '') + '</div>';
    });
    $('qrList').innerHTML = h; $('qrList').scrollTop = 0; $('qres').classList.add('on'); G.qresOpen = true;
  }

  /* ---------- écran entre deux parties ---------- */
  function breakEl() {
    let el = document.getElementById('qBreak'); if (el) return el;
    el = document.createElement('div'); el.id = 'qBreak'; el.setAttribute('role', 'status');
    el.innerHTML = '<h3></h3><p></p><div class="lst"></div><div class="bar"><i></i></div><div class="btn sm" id="qbGo" role="button"></div>';
    document.body.appendChild(el);
    el.querySelector('#qbGo').addEventListener('click', () => cont(G0));
    return el;
  }
  function showBreak(G, out) {
    const el = out ? breakEl() : document.getElementById('qBreak'); if (!el) return;
    if (!out) { el.classList.remove('on'); return; }
    const Q = G.qualy, p = G.player, S = Q.segs[Q.seg], ord = Q.res[Q.res.length - 1].order, pos = ord.indexOf(p) + 1, t = tOf(Q, p) === Infinity ? Q.res[Q.res.length - 1].times.get(p) : tOf(Q, p);
    el.querySelector('h3').textContent = T('FIN DE {s}', { s: S.name });
    const pe = el.querySelector('p'), elim = Q.elim != null;
    pe.textContent = elim ? T('Éliminé en {s} · P{n}', { n: pos, s: S.name }) + (isFinite(t) ? ' · ' + t3(t) : '') : T('Qualifié pour la {s} · P{n}', { n: pos, s: Q.segs[Q.seg + 1].name });
    pe.className = elim ? 'ko' : 'ok';
    el.querySelector('.lst').innerHTML = '<div class="qrow head"><b>' + T('Éliminés') + '</b><span></span></div>' + out.map((c) => '<div class="qrow' + (c === p ? ' me' : '') + '"><b>' + (ord.indexOf(c) + 1) + '</b><span>#' + c.num + ' ' + esc(c === p ? T('Toi') : c.name) + '</span><em>' + t3(Q.best.get(c) ? Q.best.get(c).t : Infinity) + '</em></div>').join('');
    el.querySelector('#qbGo').textContent = elim ? T('RÉSULTATS') : T('{s} : EN PISTE', { s: Q.segs[Q.seg + 1].name });
    el.classList.add('on'); tickBreak(G);
  }
  function tickBreak(G) { const el = document.getElementById('qBreak'), Q = G.qualy; if (!el || !Q) return; const b = el.querySelector('.bar i'), w = Math.round(100 * Math.max(0, Q.brk) / HOLD) + '%'; if (b._w !== w) { b._w = w; b.style.width = w; } }

  /* ---------- affichage ---------- */
  /* bandeau du haut : partie, chrono, tour, secteurs, écart, place */
  function render(G) {
    const Q = G.qualy; if (!Q) return; const me = Q.me || {};
    setT($('qySeg'), Q.segs.length > 1 ? Q.segs[Q.seg].name : T('QUALIFICATIONS'));
    const left = Q.D - Q.clock, ck = $('qyClock');
    setT(ck, Q.phase === 'break' ? '' : left > 0 ? clk(left) : '🏁'); setC(ck, left > 0 ? '' : 'end');
    setT($('qyTxt'), Q.phase === 'out' ? T('Tour de sortie') : Q.phase === 'lap' ? fmtTime(me.cur) + (left <= 0 ? ' · ' + T('dernier tour') : '') : Q.phase === 'break' ? T('Au stand') : '');
    const view = Q.phase === 'lap' && me.sec.length ? me : me.last || null;
    for (let k = 0; k < 3; k++) {
      const el = $('qyS' + (k + 1)), v = view && view.sec[k];
      if (v != null) { setT(el, 'S' + (k + 1) + ' ' + v.toFixed(3)); setC(el, view.cls[k] || ''); }
      else { setT(el, 'S' + (k + 1)); setC(el, Q.phase === 'lap' && me.sec.length === k ? 'run' : ''); }
    }
    const b = Q.best.get(G.player), pos = myPos(Q, G.player), de = $('qyDelta');
    if (Q.phase === 'lap' && me.bad) { setT(de, T('TOUR ANNULÉ')); setC(de, 'r'); }
    else if (Q.phase === 'lap' && me.delta != null) { setT(de, 'Δ ' + sgn(me.delta)); setC(de, me.delta <= 0 ? 'g' : 'r'); }
    else { setT(de, b && pos ? 'P' + pos + ' · ' + t3(b.t) : T('sans temps')); setC(de, ''); }
    setT($('qySkip'), Q.phase === 'break' ? T('CONTINUER') : T('PASSER'));
  }
  /* tour de classement télé (Classement.tower) : la partie en cours, puis les éliminés */
  function board(G) {
    const Q = G.qualy; if (!Q || !Q.segs || Q.phase === 'over') return null;
    const order = rank(Q), S = Q.segs[Q.seg], lead = tOf(Q, order[0]), rows = [];
    const onLap = new Set(); for (let i = Q.evI; i < Q.ev.length; i++) if (Q.ev[i].s0 <= Q.clock) onLap.add(Q.ev[i].c);
    if (Q.runs) for (const [c, r] of Q.runs) if (FLY.has(r.ph)) onLap.add(c);          // lot A4 : les IA en tour lancé
    if (Q.phase === 'lap') onLap.add(G.player);
    order.forEach((c, i) => {
      const t = tOf(Q, c), f = Q.flash.get(c);
      rows.push({ c, pos: i + 1, txt: !isFinite(t) ? '—' : i === 0 ? t3(t) : '+' + (t - lead).toFixed(3), ko: S.keep > 0 && i >= S.keep, run: onLap.has(c), fl: f && f.until > Q.clock ? f.cls : '' });
    });
    for (let i = Q.outs.length - 1; i >= 0; i--) {          // les éliminés, les plus récents d'abord (grisés)
      const o = Q.outs[i];
      for (const c of o.cars) rows.push({ c, pos: rows.length + 1, txt: t3(o.times.get(c)), el: true });
    }
    const left = Q.D - Q.clock;
    return { name: Q.segs.length > 1 ? S.name : T('QUALIFS'), clock: Q.phase === 'break' ? T('FIN') : left > 0 ? clk(left) : '🏁', keep: S.keep, rows };
  }
  /* indications du tableau de bord (Game.formHud, js/15za-joueur.js) */
  function hud(G) {
    const Q = G.qualy, me = Q.me || {}, pos = myPos(Q, G.player);
    return {
      mode: T('QUALIFICATIONS') + (Q.segs.length > 1 ? ' · ' + Q.segs[Q.seg].name : ''),
      lap: T(Q.phase === 'out' ? 'TOUR DE SORTIE' : Q.phase === 'lap' ? (me.bad ? 'TOUR ANNULÉ' : 'TOUR CHRONOMÉTRÉ') : Q.phase === 'break' ? 'AU STAND' : 'QUALIFICATIONS'),
      cur: Q.phase === 'lap' ? fmtTime(me.cur) : '0:00.0', pos: pos ? 'P' + pos : Q.segs.length > 1 ? Q.segs[Q.seg].name : 'Q', of: pos ? '/' + (Q.phase === 'break' ? Q.res[Q.res.length - 1].order.length : Q.pool.length) : ''
    };
  }

  Object.assign(Qualy, { code, plan, start, update, render, finish(G, skipped) { if (skipped) skip(G); else closeAll(G, false); }, skip, cont, showResults, board, hud });
  /* Entrée pendant l'écran entre deux parties : la suite (avant : « recommencer la course ») */
  const oe = G0.onEnter; G0.onEnter = function () { if (this.qualy && this.qualy.phase === 'break' && !this.paused) { cont(this); return; } return oe.apply(this, arguments); };
}

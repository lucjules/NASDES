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
   - Grand Prix, format à tours libres : le garage (docs/QUALIFICATIONS.md). La partie est assez longue pour deux sorties ; entre deux,
     tu es au garage : choix du train de pneus dans un stock limité (05z-trains.js), circulation, temps à battre, temps qui avance plus
     vite sur demande. Les adversaires sortent deux fois, la seconde vers la fin.
   ===================================================================== */
{
  const G0 = Game, HOLD = 6;                                                     // s : écran entre deux parties
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const t3 = (t) => { if (!isFinite(t) || t <= 0) return '—'; const m = Math.floor(t / 60), s = t - m * 60; return (m ? m + ':' + (s < 10 ? '0' : '') : '') + dec(s, 3); };
  const sgn = (d) => (d < 0 ? '−' : '+') + dec(Math.abs(d), 3);          // B45
  const clk = (t) => { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  const sum = (a, n) => { let s = 0; for (let i = 0; i < n; i++) s += a[i]; return s; };
  const setT = (el, v) => { if (el && el._v !== v) { el._v = v; el.textContent = v; } };
  const setC = (el, v) => { if (el && el._c !== v) { el._c = v; el.className = v; } };

  const nom = () => (Soiree.now() || (Game.qualy && Game.qualy.practice) ? 'ESSAIS LIBRES' : 'QUALIFICATIONS');
  /* format de la séance : celui de la séance du week-end (carrière), sinon le réglage de la course rapide
     (0 un tour · 1 deux manches · 2 élimination · 3 format de la série) */
  function code(G) {
    const cr = G.mode === 'career' && !G.special ? G.career : null;
    /* volet E : Indy selon le tracé — ovale : deux tours lancés, la moyenne compte ; routier : Fast 12 / Fast 6, le format classique */
    const indy = (cd) => (G.curDisc && G.curDisc.id === 'indy' && (cd === 'fast' || cd === 'avg2') ? (typeof Drs !== 'undefined' && Drs.oval() ? 'avg2' : 'fast') : cd);
    if (cr && Weekend.on(cr)) { const s = G.wkQ != null ? Weekend.prog(cr)[G.wkQ] : null; return indy(Weekend.qCode(s ? s.f : Weekend.qualyCode(cr.cat))); }
    if (Soiree.now()) return 'time';          // soirée en salle : une séance d'essais
    const o = Save.opt.qualyFmt | 0;          // (Weekend.qualyCode : en Grand Prix, le format de l'époque)
    return o === 3 ? indy(Weekend.qCode(Weekend.qualyCode(G.curDisc ? G.curDisc.id : 'stock'))) : ['one', 'two', 'ko'][o] || 'one';
  }
  const PRAC_DISC = new Set(['gp', 'freg', 'fesp', 'fe', 'indy', 'gt', 'proto', 'hyper']);
  const practiceWanted = (G) => !G.netRun && !G.special && !(typeof Duo !== 'undefined' && Duo.on) && (Save.opt.practice | 0) > 0 && G.curDisc && PRAC_DISC.has(G.curDisc.id) && !G._pracDone;
  /* les parties : nom et nombre de qualifiés (0 : la dernière) ; un plateau trop petit en a moins */
  function plan(cd, n) {
    const names = Soiree.now() ? ['ESSAIS'] : Weekend.QPLAN[cd] || Weekend.QPLAN.one, keeps = Weekend.qKeeps(cd, n), segs = []; let size = n;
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
    return Q.pool.slice().sort((a, b) => { if (Q.clsHp && (a.cls | 0) !== (b.cls | 0)) return (a.cls | 0) - (b.cls | 0); const x = tOf(Q, a), y = tOf(Q, b); if (isFinite(x) !== isFinite(y)) return isFinite(x) ? -1 : 1; if (x !== y) return x < y ? -1 : 1; return (Q.prev.get(a) || 0) - (Q.prev.get(b) || 0); });          // A11 : sans temps = fond de la partie ; hyperpole multi-classes : classé par classe, puis au temps
  }
  /* hyperpole par classe : les 5 meilleurs de chaque classe passent (proto et GT), pas les 10 meilleurs au général */
  const clsKeep = (Q, order) => { const seen = {}, keep = new Set(); for (const c of order) { const k = c.cls | 0; seen[k] = (seen[k] || 0) + 1; if (seen[k] <= 5) keep.add(c); } return keep; };
  /* placer le joueur au début de son tour de sortie (à 35 % de la ligne, lancé) ou à l'arrêt (entre deux parties) */
  /* départ lancé sûr : au début de la plus longue ligne droite entre 45 % et 20 % du tour avant la ligne, à une vitesse que la suite
     permet (profil de vitesse de la piste, avec de la marge). Avant : toujours à 35 % du tour, lancé à 60 % de la vitesse maximale,
     parfois juste avant un virage serré : sans réflexe immédiat, droit dans le mur. */
  let flyMemo = null;          // (placeMe est rappelé à chaque image pendant la pause entre deux parties : calculé une fois par piste et par voiture)
  function flyStart(p) {
    const key = Track.id + ':' + Track.total + ':' + Phys.mode + ':' + [p.P.vMax, p.P.accel, p.P.brake, p.P.grip, p.P.aero].join(':');
    if (flyMemo && flyMemo.key === key) return flyMemo;
    const L = Track.total, K = 1 / 350; let s0 = Track.wrap(-L * 0.35), best = -1;
    for (let x = 0.65; x >= 0.25 - 1e-9; x -= 0.01) {          // sortie plus tôt dans le tour : un vrai tour de sortie à chauffer les pneus, pas un spawn lancé au tiers du circuit
      const s = Track.wrap(-L * x); let len = 0;
      while (len < 400 && Math.abs(Track.curvAt(s + len)) < K) len += 5;
      if (len > best + 20) { best = len; s0 = s; }
    }
    for (let k = 0; k < 20 && Math.abs(Track.curvAt(s0)) > 1 / 5000; k++) s0 = Track.wrap(s0 + 5);          // audit 8, lot C : la sortie du virage d'avant est raccordée (la courbure y descend peu à peu) ; on part là où la ligne droite commence vraiment, sinon la voiture lâchée sans commande file tout droit pendant que la piste tourne encore de quelques degrés
    let v = p.P.vMax * 0.45;          // départ contrôlé, expliqué par le bandeau « Tour de sortie »
    try {
      Line.ensure(); const o = {}; Line.lapTime(p.P, 'center', 0.85, o);
      if (o.V && o.ds) { const n = o.V.length; let m = Infinity; for (let d = 0; d <= 160; d += o.ds) { const i = ((Math.floor((s0 + d) / o.ds) % n) + n) % n; m = Math.min(m, o.V[i]); } if (isFinite(m) && m > 5) v = Math.min(v, 0.65 * m); }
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
    let lap = Qualy.solo(G0, c).t * Q.kc * (1 + 0.0015 + (rng() - 0.5) * 0.008 - 0.001 * s0 / Q.D);
    if (Q.code === 'avg2') lap = (lap + Qualy.solo(G0, c).t * Q.kc * (1 + 0.0015 + (rng() - 0.5) * 0.008)) / 2;          // moyenne des deux tours lancés
    if (rng() < 0.07) lap *= 1.01 + 0.02 * rng();                                       // une faute
    const e = Q.split.map((f) => f * (1 + (rng() - 0.5) * 0.012)), se = e[0] + e[1] + e[2];
    return { s0, at: s0 + lap, c, t: lap, sec: e.map((x) => lap * x / se) };
  }
  const segRng = (G, Q, k) => mulberry32((((G.seed || 1) ^ k) + (Q.seg + 1) * 7919) >>> 0 || 1);
  function genLaps(G, Q) {
    const rng = segRng(G, Q, 0x2f6b), D = Q.D, one = Q.laps >= 1, ev = [];          // un passage par voiture (un tour, ou les deux tours de l'ovale Indy)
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
      const late = rng() < 0.15, ls = Q.D * (late ? 0.6 + 0.3 * rng() : (Q.gar ? 0.1 + 0.32 * rng() : 0.05 + 0.55 * rng()));
      Q.runs.set(c, { ph: 'wait', at: Math.max(0.5, ls - (pitLane(Q) ? 1.05 : 0.45) * Q.ref), laps:          // A5 : sortie des stands + tour de sortie complet
         rng() < 0.7 ? 2 : 1, n: 0, base: 0, lap0: 0, sec: [], bad: false, offT: 0, stuck: 0, in0: 0, k: 0.996 + 0.006 * rng() });
      if (Q.gar) { const r = Q.runs.get(c); r.laps = rng() < 0.3 ? 2 : 1; if (!late) r.next = Q.D * (0.66 + 0.26 * rng()) - (pitLane(Q) ? 1.05 : 0.45) * Q.ref; }          // garage : une première sortie pour assurer, une seconde en fin de partie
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
  /* A5 : la voie des stands se conduit en qualifications (formats à garage, stands existants).
     Sortie de sa boîte au limiteur, tour de sortie complet, rentrée par la voie jusqu'à la boîte.
     Repli téléporté seulement si les stands n'existent pas sur ce circuit. */
  const pitLane = (Q) => !!(Q && Q.gar && CFG.pit && !CFG.pit.none && !Track.dirt);
  /* charge de qualifications : de quoi faire sortie + tours lancés + rentrée sur CE circuit (avant : 18 % fixes,
     parfois insuffisants sur les longs tracés, panne sèche sans message) */
  const qFuel = (c) => { let per = 0; try { per = Strat.lapFuel(G0, c); } catch (e) { per = 0; } return clamp(Math.max(FUEL.tank * 0.18, per * 4.5), 0, FUEL.tank); };
  const stallSOf = (c) => Pit.stallS(Pit.stallOf(c));
  function enter(G, Q, c, r, s) {
    if (pitLane(Q)) {
      c.resetDamage(); c.gone = false; c.group.visible = true; c.capV = 0; c.pit = null; c.hold = false; c.finished = false;
      c.fuel = qFuel(c); const stk = Q.aiStock && Q.aiStock.get(c); c.tire = stk && stk.used >= 3 ? stk.wear : 0; if (stk && stk.used < 3) stk.used++; c.comp = Tyres.best(Weather.lineWet()) || Q.soft; c.tt = COMP[c.comp] ? COMP[c.comp].topt : c.tt;
      const ss0 = stallSOf(c); c.place(ss0, CFG.pit.stallLat); c.dist = ss0; c.prevS = c.pj.s; c.lapIdx = -1; c.vx = c.vz = 0;
      c.restartLat = CFG.pit.lat;
      const a = c.ai; a.qRun = 'out'; a.lapK = 0.92; a.mode = 'follow'; a.passTarget = null; a.inc = false; a.rj = false; a.rec = false; a.lw = 0; a.lsS = null; a.lat = CFG.pit.stallLat;
      r.ph = 'out'; r.stuck = 0; r.pitOut = true; r.pitIn = false;
      return;
    }
    const f = Track.frame(s, {}), fs = flyStart(G.player), Ls = Line.ready ? Line.latAt(s) : 0, lat = clamp(-Math.sign(Ls || 1) * (Track.HW - 3), -(Track.HW - 3), Track.HW - 3);
    c.resetDamage(); c.gone = false; c.group.visible = true; c.capV = 0; c.restartLat = null; c.pit = null; c.hold = false; c.finished = false;
    c.fuel = qFuel(c); const stk = Q.aiStock && Q.aiStock.get(c); c.tire = stk && stk.used >= 3 ? stk.wear : 0; if (stk && stk.used < 3) stk.used++; if (Q.gar) c.comp = Tyres.best(Weather.lineWet()) || Q.soft; c.tt = COMP[c.comp] ? COMP[c.comp].topt : c.tt;          // A9 : charge légère (18 %) ; A9/A32 : stock limité aussi pour les IA (3 trains frais par séance, ensuite le train usé)
    c.place(s, lat); c.dist = s - Track.total; c.prevS = c.pj.s; c.lapIdx = -1;
    const v0 = 0.85 * fs.v; c.vx = Math.sin(f.th) * v0; c.vz = Math.cos(f.th) * v0;
    const a = c.ai; a.qRun = 'out'; a.lapK = 0.92; a.mode = 'follow'; a.passTarget = null; a.inc = false; a.rj = false; a.rec = false; a.lw = 0; a.lsS = null; a.lat = lat;
    r.ph = 'out'; r.stuck = 0;
  }
  function leave(c, r) {
    const stk = Game.qualy && Game.qualy.aiStock && Game.qualy.aiStock.get(c); if (stk) stk.wear = Math.max(stk.wear, Math.min(1, c.tire || 0));          // A9 : l'usure de la sortie est gardée
    c.resetDamage(); c.gone = true; c.group.visible = false; c.restartLat = null; c.vx = c.vz = 0; c.thr = c.brk = c.steer = 0;
    if (c.ai) { c.ai.qRun = null; c.ai.lapK = 1; }
    r.ph = 'done';
  }
  function toIn(c, r) { r.ph = 'in'; r.in0 = c.dist; r.pitIn = pitLane(Game.qualy); if (c.ai) { c.ai.qRun = 'in'; c.ai.lapK = 0.8; } }          // A5 : rentrée conduite jusqu'à la boîte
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
    const L = Track.total, o = Save.raceOpt(G), lim = o.limits && !G.noPen && Track.def.apronOuter > 0 && !Track.dirt;
    for (const [c, r] of Q.runs) {
      if (r.ph === 'done') continue;
      if (r.ph === 'wait') {
        if (Q.clock < r.at) continue;
        if (Q.clock > Q.D - Math.max(0.25 * Q.ref, Track.wrap(-flyStart(G.player).s) / Math.max(12, flyStart(G.player).v * 1.15) + 2)) { r.ph = 'done'; r.miss = true; continue; }          // N-A8 : trop tard pour passer la ligne avant le drapeau
        if (pitLane(Q)) {          // A5 : sortir de sa boîte si la voie est libre autour
          const ss0 = stallSOf(c), busy = G.cars.some((o) => o !== c && !o.gone && Track.inPit(o.pj.s, o.pj.lat) && Math.abs(Track.wrapDelta(o.pj.s, ss0)) < 26);
          if (!busy) enter(G, Q, c, r, ss0);
          continue;
        }
        const fs = flyStart(G.player);
        for (let back = 0; back <= Math.max(240, Math.min(400, 0.45 * L)); back += 40) { const s = Track.wrap(fs.s - back); if (freeAt(G, Q, c, s)) { enter(G, Q, c, r, s); break; } }
        continue;
      }
      let d = c.dist; const v = Math.max(1, Math.hypot(c.vx, c.vz));
      r.stuck = v < 3 ? r.stuck + dt : 0;
      if (c.out || r.stuck > 6) { if (r.ph === 'lap') r.cut = true; if (Q.clock < Q.D) Q.holdT = Math.max(Q.holdT || 0, 9); leave(c, r); continue; }          // A10 : gros crash, horloge arrêtée le temps de dégager          // voiture hors d'usage, ou arrêtée : fin de la sortie
      if (r.pitOut) {          // A5 : dans la voie, puis tour de sortie complet (la ligne ne lance pas le chrono)
        const ss = Track.sSigned(c.pj.s);
        if (ss > CFG.pit.exitS || c.pj.lat < CFG.pit.laneIn) { r.pitOut = false; c.restartLat = null; if (c.dist >= 0) c.dist -= L; d = c.dist; }          // d relu : sinon le chrono partait à la sortie des stands, et le tour de sortie comptait comme temps
        else { c.restartLat = CFG.pit.lat; continue; }
      }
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
      if (r.ph === 'in' && r.pitIn) {          // A5 : viser l'entrée, suivre la voie, disparaître à sa boîte
        const ss = Track.sSigned(c.pj.s), toEntry = Track.wrapDelta(CFG.pit.entryS, c.pj.s);
        if (Track.inPit(c.pj.s, c.pj.lat) && ss > CFG.pit.laneStart) {
          c.restartLat = CFG.pit.lat;
          if (Math.abs(Track.wrapDelta(stallSOf(c), c.pj.s)) < 14 || ss > CFG.pit.laneEnd - 10) { r.pitIn = false; c.restartLat = null; }
          else continue;
        } else if (toEntry > -40 && toEntry < 320) { c.restartLat = CFG.pit.lat; continue; }
        else if (d - r.in0 > 1.15 * L) r.pitIn = false;          // repli : rentrée manquée, fin de sortie comme avant
        else continue;
      }
      if (r.ph === 'in' && (r.pitIn === false && d - r.in0 > 0.35 * L || d - r.in0 > 1.2 * L)) {
        leave(c, r);
        /* tour gâché (limites de piste, faute, trafic) : plus de 2,5 % du meilleur temps de la séance, ou aucun temps ; s'il reste de quoi
           faire un tour de sortie et un tour lancé avant le drapeau, elle ressort une fois, quelques secondes plus tard */
        const b = Q.best.get(c);
        if (r.next) { r.ph = 'wait'; r.at = Math.max(Q.clock + 5, r.next); r.next = 0; r.laps = r.n + 1; }
        else if (!r.again && (!b || b.t > 1.025 * Q.obLap) && Q.clock + 3 + 0.5 * Q.ref < Q.D) { r.again = 1; r.ph = 'wait'; r.at = Q.clock + 3; r.laps = r.n + 1; }
        continue;
      }
      if ((r.ph === 'out' || r.ph === 'in') && !r.pitOut && (!r.pitIn || Track.wrapDelta(CFG.pit.entryS, c.pj.s) > 320)) giveWay(G, Q, c, r);          // A5 : dans la voie, on suit la voie
    }
  }
  /* fin de partie : les IA rentrent ; un tour lancé en cours ou pas encore fait (partie finie plus tôt, PASSER), une sortie manquée ou
     gâchée (place jamais libre, voiture accidentée, limites de piste) reçoivent un temps du modèle : personne ne reste sans temps à cause
     d'un aléa de la simulation */
  function closeRuns(G, Q) {
    if (!Q.runs) return;
    const rng = segRng(G, Q, 0x3c91), ex = [];
    for (const [c, r] of Q.runs) {
      const left = (r.miss || r.cut) && !Q.best.has(c) ? 0 : r.ph === 'wait' || r.ph === 'out' || r.ph === 'lap' ? Math.max(1, r.laps - r.n) + (r.next ? 1 : 0) : r.next || !Q.best.has(c) ? 1 : 0;          // A6 : sortie manquée ou gâchée sans temps = sans temps, pas de chrono inventé
      if (r.ph !== 'done') leave(c, r);
      for (let k = 0; k < left; k++) ex.push(modelLap(Q, c, Q.D * (0.3 + 0.6 * rng()), rng));
    }
    for (const e of ex) applyLap(Q, e, false);
    Q.runs = null;
  }
  /* une partie commence (sans le joueur s'il est éliminé : simulée) */
  function openSeg(G, k) {
    const Q = G.qualy; Q.seg = k; Q.clock = 0;
    /* A7 : durées compressées par défaut ; « Durées réelles » (réglage) donne les vraies minutes de la série
       (Q1 18, Q2 15, Q3 12 ; shootout 12/10/8 ; hyperpole 15/10 ; groupes FE 10, duels courts ; kart 8 min).
       Au garage, le temps s'accélère : on n'attend pas 18 minutes les bras croisés. */
    const REEL = { ko: Q.sq ? [720, 600, 480] : [1080, 900, 720], fast: [600, 600, 360], hp: [900, 600], grp: [600, 420, 300], time: [480] };
    Q.D = G.profile && G.profile.opt.qdur && REEL[Q.code] && !Q.laps ? REEL[Q.code][k] || REEL[Q.code][REEL[Q.code].length - 1]
      : Q.ref * (Q.practice ? (Save.opt.practice === 2 ? 4.5 : 2.2) : Q.laps === 1 ? 1.7 : Q.code === 'avg2' ? 2.6 : Q.gar ? (Q.segs.length === 1 ? 6.5 : Q.segs.length === 2 ? [5.5, 4.5][k] : [6.5, 5.5, 5.0][k] || 5.0) * (Q.sq ? 0.75 : 1) : k === 0 ? 3.4 : 3.2);
    if (Q.gar && !Q.practice && !(G.profile && G.profile.opt.qdur)) Q.D = Math.min(Q.D, Math.max(3.6 * Q.ref, [420, 360, 330][k] || 330));          // durées compressées : un long tour (poids lourds, 1 min 56) donnait 35 minutes de qualifications
    Q.best = new Map(); Q.evI = 0; Q.flash = new Map(); Q.runs = null; Q.fix = 0; Q.go = false; Q.ob = [Infinity, Infinity, Infinity]; Q.pb = [Infinity, Infinity, Infinity];          // références de secteurs par partie, pas entre segments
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
    if (Q.clsHp) { const keep = clsKeep(Q, order), out = order.filter((c) => !keep.has(c)); Q.outs.push({ seg: Q.seg, cars: out, times }); Q.pool = order.filter((c) => keep.has(c)); return out; }
    const out = order.slice(S.keep); Q.outs.push({ seg: Q.seg, cars: out, times }); Q.pool = order.slice(0, S.keep);
    return out;
  }
  /* parties restantes, sans le joueur (éliminé, ou qualifications passées) */
  function simRest(G) {
    const Q = G.qualy;
    while (Q.segs[Q.seg].keep && Q.seg < Q.segs.length - 1) { openSeg(G, Q.seg + 1); closeSeg(G); }
  }

  /* ---------- la séance ---------- */
  function start(G, practice) {
    const R = G.race, p = G.player; R.state = 'qualy'; R.t = 0; BoxQ.vide();
    const saved = G.cars.map((c) => c.gone), pool = G.cars.filter((c, i) => !c.absent && !saved[i]), cd = practice ? 'time' : code(G);          // essais libres : une séance libre, sans élimination, avant les vraies qualifications
    G.qualyGrid = null; G.qualyNote = ''; G.qualyInfo = null;
    const Q = G.qualy = { phase: 'out', t: 0, time: 0, saved, keep: { fuel: p.fuel, tire: p.tire, tt: p.tt, comp: p.comp }, code: cd, segs: plan(cd, pool.length), laps: Weekend.QLAPS[cd] || 0,
      ref: Qualy.reference(G), split: Qualy.split(G), pool, prev: new Map(pool.slice().sort((a, b) => a.rank - b.rank).map((c, i) => [c, i])),
      outs: [], res: [], ob: [Infinity, Infinity, Infinity], obLap: Infinity, obBest: null, pb: [Infinity, Infinity, Infinity], seg: 0, clock: 0, me: null, kc: 1, practice: !!practice };
    /* lot A4 : les IA roulent dans les formats à tours libres. Pendant la séance, le hasard de la course est mis de côté (la séance a le
       sien : la course reste la même quelle que soit la durée de tes qualifications), ainsi que les statistiques de la course ; carburant,
       pneus et énergie des IA sont rendus à la fin */
    Q.phys = !Q.laps && !Track.dirt; Q.clsHp = Q.code === 'hp' && new Set(pool.map((c) => c.cls | 0)).size > 1;          // hyperpole par classe si le plateau est multi-classes
    Q.rng0 = G.rng; G.rng = mulberry32((((G.seed || 1) ^ 0x51a7e) >>> 0) || 1);
    Q.gar = Q.phys; Q.aiStock = new Map(pool.filter((c) => c !== p).map((c) => [c, { used: 0, wear: 0 }]));          // A3/A4 : garage, choix des pneus et RENTRER dans toutes les disciplines à tours libres, kart compris
    if (Q.gar) {
      const ses = G.wkQ != null && G.mode === 'career' && G.career ? Weekend.prog(G.career)[G.wkQ] : null; Q.sq = !!ses && ses.tag === 'sq';
      if (Q.sq) for (const S of Q.segs) S.name = 'S' + S.name;
      if (!G.tyreAlloc) Trains.open(G, Q.sq); Q.soft = Trains.dry()[0]; const c1 = pool.find((c) => c !== p && c.ai);
      if (c1 && Q.soft !== 1) Q.kc = clamp(Qualy.simLap(G, c1, Q.soft).t / Qualy.simLap(G, c1, 1).t, 0.94, 1.02);          // les tours calculés (parties simulées) sont donnés en gommes moyennes : ramenés à la gomme du jour
    }
    Q.stats0 = Object.assign({}, G.stats, G.stats.mk ? { mk: Object.assign({}, G.stats.mk) } : {});
    Q.aiKeep = new Map(); for (const c of G.cars) if (c !== p && c.ai) Q.aiKeep.set(c, { fuel: c.fuel, tire: c.tire, tt: c.tt, comp: c.comp, energy: c.energy });
    for (const c of G.cars) if (c !== p) { c.gone = true; c.group.visible = false; }
    if (!Q.phys) for (const c of pool) if (c !== p) Qualy.solo(G, c);          // tours seuls en piste calculés d'un coup, avant la séance (≈ 30 ms chacun, gardés en mémoire)
    if (practice) Q.segs = [{ name: T('ESSAIS LIBRES'), keep: 0 }];
    startSeg(G, 0);
    $('qualy').classList.add('on');
    render(G);
  }
  function startSeg(G, k) {
    const Q = G.qualy, p = G.player;
    openSeg(G, k); Q.phase = 'out';
    Q.me = { n: 0, base: 0, lap0: 0, cur: 0, sec: [], cls: [], bad: false, offT: 0, delta: null, info: '' };
    Object.assign(p, Q.keep); p.resetDamage(); if (!Q.gar) p.fuel = qFuel(p);          // charge de qualifications, comme les adversaires (rendue à la fin de la séance)
    placeMe(G, !Q.gar); ChaseCam.snap();
    if (Q.gar) toGarage(G); else if (!auto(G) && (Q.laps >= 1 || (k === 0 && BoxQ.peut(G)))) attend(G);          // A3 : choix de gomme avant le tour unique (ovales, terre, stock-car…)
    if (Q.phase !== 'garage') G.flagBanner = { txt: Q.segs.length > 1 ? Q.segs[k].name : nom(), cls: 'fin', until: G.time + 2 };
    showBreak(G, null);
  }
  /* temps de référence pour l'écart : le premier de la partie (toi, si c'est toi : ton meilleur tour) ; personne encore : le meilleur de la séance */
  const leader = (Q) => { let b = null; for (const v of Q.best.values()) if (!b || v.t < b.t) b = v; return b || Q.obBest || null; };
  function onSector(G, k, v) {
    const Q = G.qualy, me = Q.me, ref = leader(Q);
    me.sec[k] = v;
    me.cls[k] = me.bad ? 'bad' : v < Q.ob[k] ? 'ob' : v < Q.pb[k] ? 'pb' : 'sl';
    if (!me.bad && v < Q.ob[k]) Sound.beep(1175, 0.08, 0.08);          // références commitées seulement si le tour entier est valide (onLap) : un secteur d'un tour ensuite annulé ne reste pas violet/vert
    me.delta = ref && !me.bad ? sum(me.sec, k + 1) - sum(ref.sec, k + 1) : null;
  }
  function onLap(G, t) {
    const Q = G.qualy, me = Q.me, p = G.player; me.n++;
    me.last = { sec: me.sec.slice(), cls: me.cls.slice(), bad: me.bad, t };
    if (me.bad) { me.info = T('TOUR ANNULÉ'); G.toast(T('Tour annulé : limites de piste ({t})', { t: t3(t) }), 2600); return; }
    if (Q.code === 'avg2') {          // ovale Indy : la moyenne des deux tours lancés compte, un tour annulé ne compte pas
      me.times = me.times || []; me.times.push(t);
      if (me.times.length < 2) { me.info = T('TOUR 1/2'); G.toast(T('{t} · premier tour, encore un : la moyenne des deux comptera', { t: t3(t) }), 3000); return; }
      t = (me.times[0] + me.times[1]) / 2; me.sec = me.sec.map((x) => x); }

    for (let k = 0; k < 3; k++) { if (me.sec[k] < Q.ob[k]) Q.ob[k] = me.sec[k]; if (me.sec[k] < Q.pb[k]) Q.pb[k] = me.sec[k]; }          // tour valide : ses secteurs deviennent les références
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
    const Q = G.qualy, me = Q.me, p = G.player, L = Track.total, v = Math.max(1, Math.hypot(p.vx, p.vz)); let d = p.dist;
    if (Q.phase === 'out') {
      if (Q.pitOut) {          // A5 : sortie de la voie, puis tour de sortie complet
        const ss = Track.sSigned(p.pj.s);
        if (ss > CFG.pit.exitS || p.pj.lat < CFG.pit.laneIn) { Q.pitOut = false; p.restartLat = null; p.limiter = false; if (p.dist >= 0) p.dist -= L; d = p.dist; G.toast(T('Tour de sortie : chauffe les pneus'), 2200); }
        else { p.restartLat = CFG.pit.lat; return; }
      }
      if (d >= 0) {
        const tc = Q.clock - d / v;
        if (tc >= Q.D || (Q.laps && (Q.code === 'avg2' ? (me.times || []).length >= 2 : me.n >= Q.laps))) { Q.phase = 'in'; return; }
        Q.phase = 'lap'; me.base = 0; me.lap0 = tc; me.sec = []; me.cls = []; me.bad = false; me.offT = 0; me.delta = null;
      } else if (Q.clock >= Q.D) { Q.phase = 'in'; return; }                    // drapeau tombé pendant le tour de sortie
    }
    if (Q.phase !== 'lap') return;
    const x = d - me.base; me.cur = Q.clock - me.lap0; Q.time = me.cur;
    const k = Math.min(3, Math.floor(x * 3 / L));
    while (me.sec.length < k) { const j = me.sec.length, tc = Q.clock - (x - (j + 1) * L / 3) / v; onSector(G, j, tc - me.lap0 - sum(me.sec, j)); }
    if (x >= L) {
      const tEnd = me.lap0 + sum(me.sec, 3); onLap(G, sum(me.sec, 3));
      if (tEnd >= Q.D || (Q.laps && (Q.code === 'avg2' ? (me.times || []).length >= 2 : me.n >= Q.laps))) { if (pitLane(Q) && !auto(G)) { Q.phase = 'inpit'; Q.inT = Q.clock; Q.afterFlag = true; G.toast(T('Drapeau : rentre aux stands par la voie'), 3000); } else Q.phase = 'in'; return; }          // A5
      me.base += L; me.lap0 = tEnd; me.sec = []; me.cls = []; me.bad = false; me.offT = 0; me.delta = null;
      return;
    }
    // limites de piste (même règle qu'en course, js/15o-rules2.js) : sortie franche de plus de 0,3 s → tour annulé
    const o = Save.raceOpt(G);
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
    if (Q.phase === 'garage') { garageTick(G, dt); if (Q.phase === 'garage') render(G); return; }
    if (Q.holdT > 0) {          // A10 : drapeau rouge de qualifications, le chrono de la partie est figé
      fige(Q, dt);
      if (!Q._holdSaid) { Q._holdSaid = true; G.flagBanner = { txt: T('DRAPEAU ROUGE : HORLOGE ARRÊTÉE'), cls: 'red', until: G.time + 2.6 }; G.toast(T('Accident : la séance est interrompue, le chrono est figé'), 3000); if (Q.phase === 'lap') Q.me.bad = true; }
      if (Q.holdT <= 0) Q._holdSaid = false;
    } else Q.clock += dt;
    { const p = G.player; if (Q.phase === 'lap' && Q.runs) for (const [c, r] of Q.runs) { if (c.gone || (r.ph !== 'out' && r.ph !== 'in')) continue; const d = Track.wrapDelta(c.pj.s, p.pj.s); if (d > 0 && d < 45 && Math.abs(c.pj.lat - p.pj.lat) < 3 && Math.hypot(c.vx, c.vz) < 0.75 * Math.hypot(p.vx, p.vz)) { if (!Q._geneT || Q.clock - Q._geneT > 8) { Q._geneT = Q.clock; G.toast(T('Jaune local : voiture lente devant, tour gêné noté par la direction'), 2400); } c.restartLat = clamp(c.pj.lat + (p.pj.lat >= c.pj.lat ? -3.4 : 3.4), -Track.HW + 1.5, Track.HW - 1.5); if (c.ai) c.ai.lapK = Math.min(c.ai.lapK || 0.85, 0.7); } } }          // A10 : jaune local et gêne en qualifications, la voiture lente s'écarte
    timing(G, dt);
    if (Q.phase === 'inpit') {          // A5 : rentrée conduite jusqu'à ta boîte
      const p = G.player, ss = Track.sSigned(p.pj.s), v = Math.hypot(p.vx, p.vz);
      if (auto(G)) { const toEntry = Track.wrapDelta(CFG.pit.entryS, p.pj.s); if (Track.inPit(p.pj.s, p.pj.lat) || (toEntry > -40 && toEntry < 320)) p.restartLat = CFG.pit.lat; }
      const arrived = Track.inPit(p.pj.s, p.pj.lat) && ss > CFG.pit.laneStart && (Math.abs(Track.wrapDelta(stallSOf(p), p.pj.s)) < 16 || ss > CFG.pit.laneEnd - 12);
      if (arrived && v < CFG.pit.limit + 3) { p.restartLat = null; p.limiter = false; if (Q.afterFlag) { Q.afterFlag = false; Q.phase = 'in'; } else { toGarage(G); render(G); return; } }
      else if (Q.clock - (Q.inT || 0) > Math.max(75, Q.ref * 1.6) || p.out) { p.restartLat = null; if (Q.afterFlag) { Q.afterFlag = false; Q.phase = 'in'; } else { toGarage(G); render(G); return; } }          // repli borné
    }
    if (Q.runs) runs(G, Q, dt);
    reveal(Q, Q.clock, true);
    if (Q.gar && G.player.out && Q.phase !== 'in') { Q.fix = Q.clock + 0.5 * Q.ref; Q.holdT = Math.max(Q.holdT || 0, 12); toGarage(G); render(G); return; }          // A10          // accident : retour au garage, l'équipe répare
    if (Phys.fuel && G.player.fuel <= 0.01 && (Q.phase === 'out' || Q.phase === 'lap') && !Q._drySaid) { Q._drySaid = true; G.toast(T('Panne sèche : retour au garage, la séance continue sans toi'), 3400); if (Q.gar) { toGarage(G); render(G); return; } Q.phase = 'in'; }          // panne sèche expliquée, jamais bloqué en piste
    if (G.player.out || (Q.phase === 'lap' && Q.clock > Q.D + Q.ref * 2.5)) Q.phase = 'in';          // voiture hors d'usage, ou tour qui n'en finit pas
    if (Q.phase === 'in') endSeg(G);
    render(G);
  }
  /* fin de ta partie (drapeau, ou PASSER) : le reste de la partie défile, puis l'écran des éliminés */
  function endSeg(G) {
    const Q = G.qualy, p = G.player, last = Q.seg >= Q.segs.length - 1 || !Q.segs[Q.seg].keep;
    if (Q.gar) { leaveGarage(G); Trains.stow(G); }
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
    if (Q.phase === 'inpit') { if (Q.afterFlag) { Q.afterFlag = false; Q.phase = 'in'; endSeg(G); } else toGarage(G); render(G); return; }          // A5 : PASSER pendant la rentrée = repli immédiat
    if (Q.gar && (Q.phase === 'out' || Q.phase === 'lap') && Q.clock < Q.D) {
      if (pitLane(Q) && !Q.pitOut) { Q.phase = 'inpit'; Q.inT = Q.clock; Q.afterFlag = false; G.toast(T('Rentre aux stands : entrée de la voie à l\'intérieur, limiteur dans la voie'), 3200); render(G); return; }          // A5 : RENTRER se conduit
      toGarage(G); render(G); return;
    }
    if (Q.phase === 'break') { cont(G); return; }
    const p = G.player;
    if (Q.practice) { endSeg(G); return; }          // passer les essais libres : on enchaîne sur les qualifications, sans pénalité
    if (Q.seg === 0 && !Q.best.has(p)) { leaveGarage(G); Q.pool = Q.pool.filter((c) => c !== p); Q.skipped = true; closeSeg(G); simRest(G); closeAll(G, true); return; }          // qualifications sautées : tu pars au fond de la grille, c'est assez ; les pneus restent neufs (partir avec 30 % d'usure contre des adversaires en gommes neuves gâchait la course)
    endSeg(G);
  }

  /* ---------- le garage (Grand Prix) ---------- */
  /* rentrer : la voiture quitte la piste, le train démonté garde son usure, le meilleur train tendre est proposé */
  function toGarage(G) {
    const Q = G.qualy, p = G.player; Trains.stow(G); Q.phase = 'garage'; Q.go = false; Q.ff = false; Q.view = null;
    p.resetDamage(); placeMe(G, false); p.gone = true; p.group.visible = false; Q.me.delta = null; ChaseCam.snap();
    Q.pick = Trains.of(G, Tyres.best(Weather.lineWet()) || Q.soft)[0]; Q.gk = ''; drawGarage(G);
  }
  /* sports sans gommes à choisir : la séance s'ouvre aussi dans ton box (ou sous ta tente) ; le chrono ne part que quand tu sors */
  const auto = (G) => !!G.player.ai || (!!G.ctrlJoueur && G.player.ctrl !== G.ctrlJoueur);          // ta voiture est conduite par l'IA (ctrlJoueur : 16-main.js)
  function attend(G) { const Q = G.qualy, p = G.player; Q.phase = 'garage'; Q.att = true; Q.go = false; Q.ff = false; Q.attComp = Tyres.best(Weather.lineWet()) || Tyres.fold(p.comp); Q.gk = ''; placeMe(G, false); p.gone = true; p.group.visible = false; drawGarage(G); }
  function leaveGarage(G) { const p = G.player, el = document.getElementById('qGar'); p.gone = false; p.group.visible = true; if (el) el.classList.remove('on'); document.body.classList.remove('qgar'); }
  const outTime = (Q) => pitLane(Q) ? Q.ref * 1.12 + 8 : Math.max(0.25 * Q.ref, Track.wrap(-flyStart(Game.player).s) / Math.max(12, flyStart(Game.player).v * 1.15) + 2);          // A5 : voie + tour de sortie complet          // N-A8 : distance réelle du spawn à la ligne, à l'allure de sortie, plus une marge
  const lastGo = (Q) => Q.D - outTime(Q) - Q.clock;          // temps restant pour passer la ligne avant le drapeau en partant maintenant
  /* sortie dégagée : personne sur le point de passer (2,5 s) ni juste devant */
  function clearOut(G) {
    if (pitLane(G.qualy)) { const ss0 = stallSOf(G.player); return !G.cars.some((o) => o !== G.player && !o.gone && Track.inPit(o.pj.s, o.pj.lat) && Math.abs(Track.wrapDelta(o.pj.s, ss0)) < 26); }          // A5 : voie libre autour de ta boîte
    const s = flyStart(G.player).s;
    for (const o of G.cars) { if (o === G.player || o.gone) continue; const d = Track.wrapDelta(o.pj.s, s); if (d > -Math.max(40, 2.5 * Math.hypot(o.vx, o.vz)) && d < 40) return false; }
    return true;
  }
  function out(G) {
    const Q = G.qualy; if (Q && Q.att && Q.phase === 'garage') { Q.att = false; leaveGarage(G); Object.assign(G.player, Q.keep); if (Q.attComp != null) { G.player.comp = Q.attComp; G.player.tire = 0; G.player.tt = COMP[Q.attComp].topt - 8; } G.player.fuel = qFuel(G.player); placeMe(G, true); ChaseCam.snap(); Q.phase = 'out'; return; }
    if (!Q || Q.phase !== 'garage' || !Q.pick || lastGo(Q) <= 0 || (Q.fix || 0) > Q.clock) return;
    if (!clearOut(G) && !(Q.go && Q.clock - Q.go > 10)) { if (!Q.go) Q.go = Q.clock || 0.01; Q.ff = false; drawGarage(G); return; }          // feu rouge en sortie des stands : on attend le trou
    const p = G.player; leaveGarage(G); p.resetDamage(); p.comp = Q.pick.k; p.tire = Trains.mount(G, p, p.comp, Q.pick); p.tt = COMP[p.comp].topt - 8; p.fuel = qFuel(p);
    if (pitLane(Q)) {          // A5 : départ de ta boîte, au limiteur dans la voie
      const ss0 = stallSOf(p); p.place(ss0, CFG.pit.stallLat); p.dist = ss0; p.prevS = p.pj.s; p.lapIdx = -1; p.vx = p.vz = 0;
      p.restartLat = CFG.pit.lat; p.limiter = true; Q.pitOut = true;
      G.toast(T('Sors de ta boîte au limiteur ({n} km/h), puis tour de sortie', { n: Math.round(CFG.pit.limit * 3.6) }), 3200);
    } else placeMe(G, true);
    ChaseCam.snap(); Q.phase = 'out'; Q.go = false; Q.me.cls = []; Q.me.sec = [];
  }
  /* un pas de la piste sans le joueur (temps accéléré) : les IA, leurs tours, le chrono.
     Même simulation que le pas normal (Game.simStep), pas un raccourci : aspiration, météo (horloge de séance R.t,
     qui avance donc au même rythme que Q.clock), carburant, usure et température des pneus (stepCar), mécanique
     (chaleur moteur, crevaison d'usure, casse), dégâts des chocs, hybride ERS et batterie FE (catsStep),
     état de la piste (ligne qui sèche). Avant : seuls la physique et le chrono avançaient — pendant l'accélération,
     les IA roulaient sans consommer, sans chauffer, batterie figée, sous une météo figée, et leurs tours
     n'étaient pas ceux qu'elles auraient faits en temps réel. Le joueur, au garage (gone), n'est touché par rien :
     au retour en piste, seuls la météo et l'état de la piste ont évolué, comme en vrai. */
  function miniStep(G, dt) {
    const Q = G.qualy, R = G.race, n = Math.max(1, Math.ceil(dt * PH.hz)), h = dt / n;
    G.time += dt; R.t += dt;
    G.updateDraft(dt);
    Weather.update(dt, R.t); for (const c of G.cars) if (!c.gone) G.fuelStep(c, dt);
    for (const c of G.cars) { c.scrapeSpd = 0; c.scrapeSoft = false; c.hitCool = Math.max(0, c.hitCool - dt); if (!c.gone && c.ctrl) c.ctrl(c, dt); }
    Impacts.length = 0;
    for (let i = 0; i < n; i++) { for (const c of G.cars) if (!c.gone) stepCar(c, h); collideCars(G.cars); }
    for (const c of G.cars) if (!c.gone) G.progress(c, dt);
    for (const c of G.cars) { const wasOut = c.out; Mech.step(c, dt, true); if (c.out && !wasOut && !c.gone && !c.hs) G.carOut(c); }
    Parts.update(dt, G.cars, R.flag === 'yellow');
    G.updateRanking();
    G.processImpacts(dt);
    G.catsStep(dt);          // hybride ERS et batterie FE des voitures en piste (les autres mécaniques de catégories sont réservées à la course)
    G.trackStateStep(dt);
    Q.clock += dt; if (Q.runs) runs(G, Q, dt); reveal(Q, Q.clock, true);
  }
  /* horloge de la séance arrêtée : les tours lancés continuent d'être chronométrés (avant : un tour de 27 s comptait 18 s pendant un drapeau rouge) */
  function fige(Q, dt) { Q.holdT -= dt; if (Q.runs) for (const r of Q.runs.values()) if (r.ph === 'lap') r.lap0 -= dt; }
  function garageTick(G, dt) {
    const Q = G.qualy; if (Q.att) { if (auto(G)) out(G); else drawGarage(G); return; }          // pilote automatique : personne n'appuiera sur le bouton
    if (Q.holdT > 0) fige(Q, dt); else Q.clock += dt;          // A10 : horloge figée sous drapeau rouge
    if (Q.runs) runs(G, Q, dt); reveal(Q, Q.clock, true);
    if (auto(G) && (Q.fix || 0) <= Q.clock) { out(G); if (Q.phase !== 'garage') return; }          // pilote automatique : personne n'appuiera sur EN PISTE
    if (Q.go) { out(G); if (Q.phase !== 'garage') return; }
    if ((Q.ff || lastGo(Q) <= 0) && !(Q.holdT > 0)) {          // jusqu'à huit fois plus vite, sans dépasser 9 ms par image : un téléphone lent avance moins vite mais ne saccade pas ; sous drapeau rouge, l'horloge reste figée même en accéléré
      const t0 = performance.now(); for (let i = 0; i < 7 && Q.clock < Q.D && performance.now() - t0 < 9; i++) miniStep(G, Math.min(dt, 1 / 30));
    }
    if (Q.clock >= Q.D) { endSeg(G); render(G); return; }
    drawGarage(G);
  }
  /* la voiture suivie par la retransmission : la mieux placée des voitures lancées, gardée tant qu'elle roule */
  function watch(G) {
    const Q = G.qualy, r = Q.runs && Q.view && Q.runs.get(Q.view); if (r && FLY.has(r.ph) && !Q.view.gone) return Q.view;
    const on = Q.runs ? [...Q.runs].filter(([c, x]) => !c.gone && x.ph !== 'done' && x.ph !== 'wait') : [];
    on.sort((a, b) => (FLY.has(b[1].ph) - FLY.has(a[1].ph)) || a[0].rank - b[0].rank); Q.view = on.length ? on[0][0] : null; return Q.view || G.player;
  }
  function garEl() {
    let el = document.getElementById('qGar'); if (el) return el;
    el = document.createElement('div'); el.id = 'qGar';
    el.innerHTML = '<div class="btn sm alt vu" data-g="vue" role="button"></div><h3></h3><p class="ps"></p><div class="sets"></div><p class="tr"></p><div class="gb"><div class="btn" data-g="out" role="button"></div><div class="btn sm alt" data-g="ff" role="button"></div><div class="btn sm alt" data-g="setup" role="button"></div></div>';
    document.body.appendChild(el);
    el.addEventListener('pointerdown', (e) => {
      const b = e.target.closest && e.target.closest('[data-g],[data-set]'), Q = G0.qualy; if (!b || !Q || Q.phase !== 'garage') return; e.preventDefault(); e.stopPropagation();
      if (b.dataset.g === 'setup') { if (Q.practice) G0.showSetup(); } else if (b.dataset.g === 'out') out(G0); else if (b.dataset.g === 'vue') { BoxQ.voit = !BoxQ.voit; drawGarage(G0); } else if (b.dataset.g === 'ff') { Q.ff = !Q.ff; drawGarage(G0); } else if (Q.att) { Q.attComp = +b.dataset.set; Q.gk = ''; drawGarage(G0); } else { Q.pick = G0.tyreSets[+b.dataset.set]; Q.gk = ''; drawGarage(G0); }
    });
    return el;
  }
  function drawGarage(G) {
    const Q = G.qualy, el = garEl(), p = G.player, S = Q.segs[Q.seg], b = Q.best.get(p), ord = rank(Q), pos = b ? ord.indexOf(p) + 1 : 0, left = lastGo(Q);
    const ek = (Q.att ? 'a' : 'g') + S.name; if (!el.classList.contains('on') || el._k !== ek) { el._k = ek; el.classList.add('on'); document.body.classList.add('qgar'); setT(el.querySelector('h3'), T(Q.att ? 'DANS TON BOX' : 'GARAGE') + ' · ' + S.name); el.classList.toggle('att', !!Q.att); if (Q.att) BoxQ.voit = true; }
    { const vu = el.querySelector('[data-g=vue]'); setT(vu, T(BoxQ.voit ? 'VOIR LA PISTE' : 'VOIR LE GARAGE')); vu.style.display = Q.att || !BoxQ.la ? 'none' : ''; }
    /* où tu en es : la limite de qualification, ou la pole en dernière partie */
    let msg, cls = ''; const cut = S.keep ? tOf(Q, ord[S.keep - 1]) : Infinity;
    if (S.keep) {
      if (!b) { msg = T('Les {k} premiers passent.', { k: S.keep }) + (isFinite(cut) ? ' ' + T('À battre : {t}', { t: t3(cut) }) : ''); }
      else if (pos <= S.keep) { const nx = tOf(Q, ord[S.keep]); msg = T('P{n} · {t}', { n: pos, t: t3(b.t) }) + ' · ' + (isFinite(nx) ? T('{d} s de marge sur l\'élimination', { d: dec(nx - b.t, 3) }) : T('qualifié pour l\'instant')); cls = 'ok'; }
      else { msg = T('P{n} · {t}', { n: pos, t: t3(b.t) }) + ' · ' + T('il te manque {d} s', { d: dec(b.t - cut, 3) }); cls = 'ko'; }
    } else { const pole = tOf(Q, ord[0]); msg = b ? T('P{n} · {t}', { n: pos, t: t3(b.t) }) + (pos > 1 ? ' · ' + T('{d} s de la pole', { d: dec(b.t - pole, 3) }) : '') : isFinite(pole) ? T('Pole provisoire : {t}', { t: t3(pole) }) : T('Personne n\'a encore de temps.'); cls = pos === 1 ? 'ok' : ''; }
    const pe = el.querySelector('.ps'); setT(pe, msg); setC(pe, 'ps ' + cls);
    if (Q.att) {
      const wetA = Weather.lineWet() > 0.15 || Weather.rain > 0.05, L = Tyres.list().filter((k2) => !Tyres.rain(k2) || wetA), kk = 'att' + Q.attComp + wetA, box = el.querySelector('.sets'), choix = L.length > 1;
      setT(el.querySelector('.tr'), (Q.code === 'avg2' ? T('Deux tours lancés, la moyenne compte.') + ' ' : Q.laps === 1 ? T('Un seul tour lancé.') + ' ' : '') + T(choix ? 'Choisis tes pneus : la séance commence quand tu sors.' : 'La séance commence quand tu sors.'));
      box.classList.toggle('choix', choix);          // une seule gomme (stock-cars…) : rien à choisir, rien à montrer
      if (Q.gk !== kk) { Q.gk = kk; box.innerHTML = L.map((k2) => '<div class="ts' + (k2 === Q.attComp ? ' on' : '') + '" data-set="' + k2 + '" role="button" aria-label="' + T(Tyres.info(k2).name) + '" style="--c:' + Tyres.info(k2).col + '"><b>' + Tyres.info(k2).letter + '</b><small>' + T(Tyres.info(k2).name) + '</small></div>').join(''); }
      const go = el.querySelector('[data-g=out]'); setT(go, T('EN PISTE')); setC(go, 'btn'); return;
    }
    const k = G.tyreSets.map((s) => s.k + ':' + Math.round(s.w * 100)).join() + '|' + G.tyreSets.indexOf(Q.pick) + '|' + (Weather.lineWet() > 0.15 || Weather.rain > 0.05 ? 'wet' : 'dry');          // N-A7 : la pluie qui arrive fait apparaître les tuiles pluie
    if (Q.gk !== k) {
      Q.gk = k; const wet = Weather.lineWet() > 0.15 || Weather.rain > 0.05;
      el.querySelector('.sets').innerHTML = G.tyreSets.map((s, i) => (Tyres.rain(s.k) && !wet ? '' : '<div class="ts' + (s === Q.pick ? ' on' : '') + '" data-set="' + i + '" role="button" aria-label="' + T(Tyres.info(s.k).name) + '" style="--c:' + Tyres.info(s.k).col + '"><b>' + Tyres.info(s.k).letter + '</b><small>' + (s.w < 0.005 ? T('neuf') : Math.max(1, Math.round(s.w * 100)) + ' %') + '</small></div>')).join('');
    }
    let n = 0; for (const c of G.cars) if (c !== p && !c.gone) n++;
    const fix = (Q.fix || 0) - Q.clock;
    setT(el.querySelector('.tr'), fix > 0 ? T('L\'équipe répare : {t}', { t: clk(fix) }) : left <= 0 ? T('Plus le temps pour un tour lancé.') : (n > 1 ? T('{n} voitures en piste', { n }) : n ? T('1 voiture en piste') : T('Piste libre')) + ' · ' + T('dernière sortie dans {t}', { t: clk(left) }));
    const go = el.querySelector('[data-g=out]'); setT(go, Q.go ? T('FEU ROUGE…') : T('EN PISTE')); setC(go, 'btn' + (left <= 0 || fix > 0 ? ' off' : ''));
    const ff = el.querySelector('[data-g=ff]'); setT(ff, Q.ff ? T('TEMPS NORMAL') : T('ACCÉLÉRER LE TEMPS')); setC(ff, 'btn sm alt' + (Q.ff ? ' on' : '')); const su = el.querySelector('[data-g=setup]'); if (su) { setT(su, T('RÉGLAGES')); su.style.display = Q.practice ? '' : 'none'; }
  }
  /* gomme du départ, prise dans ce qui reste du stock (choix sur l'écran des résultats) */
  function startTyre(G, k) {
    const p = G.player; if (!G.tyreSets) return; if (!Trains.of(G, k).length) k = Trains.dry()[0];
    p.comp = k; p.tire = Trains.mount(G, p, k); p.tt = COMP[k].topt - 22; p.compsUsed = new Set([k]);
  }

  /* ---------- résultat ---------- */
  function closeAll(G, skipped) {
    const Q = G.qualy; if (!Q || Q.phase === 'over') return; Q.phase = 'over';
    const p = G.player;
    if (Q.runs) closeRuns(G, Q);
    if (Q.aiKeep) for (const [c, k] of Q.aiKeep) { c.resetDamage(); Object.assign(c, k); c.capV = 0; c.restartLat = null; c.pit = null; c.hold = false; if (c.ai) { c.ai.qRun = null; c.ai.lapK = 1; } }          // lot A4
    if (Q.rng0) G.rng = Q.rng0; if (Q.stats0) G.stats = Q.stats0;
    if (Q.gar) { leaveGarage(G); Trains.stow(G); }
    G.cars.forEach((c, i) => { c.gone = Q.saved[i]; c.group.visible = !c.gone; }); Object.assign(p, Q.keep); p.resetDamage();
    if (Q.practice) {          // fin des essais libres : rien n'est figé, les qualifications commencent (réglages gardés, stock de pneus rendu)
      G._pracDone = true; G.tyreSets = null; $('qualy').classList.remove('on'); showBreak(G, null);
      G.toast(T('Essais libres terminés : place aux qualifications'), 3000); start(G); return; }
    if (Q.gar) startTyre(G, p.comp);
    const fin = Q.res[Q.res.length - 1], rows = fin.order.map((c) => ({ c, t: fin.times.get(c), seg: fin.seg }));
    for (let i = Q.outs.length - 1; i >= 0; i--) { const o = Q.outs[i]; for (const c of o.cars) rows.push({ c, t: o.times.get(c), seg: o.seg }); }
    if (skipped) {          // pas de chrono : en course rapide, la place choisie dans le menu ; sinon une place au milieu de la grille
      const qs = G.mode === 'quick' && !G.special && Save.quick && Save.quick.last ? Save.quick.last.start | 0 : -1;
      const slot = qs > 0 ? qs - 1 : rows.length;          // sans temps : fond de grille (sauf place de départ choisie dans le menu de course rapide)
      rows.splice(Math.min(rows.length, Math.max(0, slot)), 0, { c: p, t: Infinity, seg: -1 });
    }
    if (G.curDisc && G.curDisc.id === 'gp' && rows.length && isFinite(rows[0].t)) { const lim = rows[0].t * 1.07, dnq = rows.filter((o) => isFinite(o.t) && o.t > lim); if (dnq.length && dnq.length < rows.length) { rows.splice(0, rows.length, ...rows.filter((o) => isFinite(o.t) && !dnq.includes(o)), ...dnq, ...rows.filter((o) => !isFinite(o.t))); if (dnq.some((o) => o.c === p)) G.toast(T('Hors des 107 % : tu pars du fond de la grille'), 3200); } }          // A11 : règle des 107 % en Grand Prix ; sans temps derrière les hors-délai
    G.qualyRes = rows.map((o, i) => ({ id: o.c.id, name: o.c.name, num: o.c.num, t: o.t, pos: i + 1, seg: o.seg, segName: o.seg >= 0 && Q.segs.length > 1 ? Q.segs[o.seg].name : '' }));
    G.qualyInfo = { code: Q.code, segs: Q.segs.map((s) => s.name), last: Q.segs.length - 1 };
    Rules.regrid(G, rows.map((o) => o.c));
    $('qualy').classList.remove('on'); showBreak(G, null);
    Qualy.showResults(G, skipped);
    if (!skipped && Qualy.parcFerme) Qualy.parcFerme(G);
  }
  function showResults(G, skipped, again) {
    if (!again) G.qPieces = 0;
    if (!again && G.wkQ != null && G.mode === 'career') Weekend.afterQualy(G);          // R4 : grille du week-end (séances simulées ensuite, grille inversée, pénalités)
    const rows = G.qualyRes, me = rows.find((r) => r.id === 0), info = G.qualyInfo || { segs: [], last: 0 };
    const grid = G.qualyGrid, gpos = grid ? new Map(grid.map((id, k) => [id, k + 1])) : null, differs = !!grid && grid.some((id, k) => !rows[k] || rows[k].id !== id);
    const pole = rows[0], segOf = (r) => (r.seg != null ? r.seg : info.last);
    let h = '<div class="qrow head"><b>' + T('CLASSEMENT') + '</b><span>' + (skipped || !me || !isFinite(me.t) ? T('qualifications passées') : T('ta place : P{n} · {t}', { n: me.pos, t: t3(me.t) })) + '</span></div>';
    if (differs) h += '<div class="qnote">' + esc(G.qualyNote || T('La grille de la course n\'est pas l\'ordre des qualifications.')) + ' <b>' + T('Tu pars P{n}.', { n: gpos.get(0) }) + '</b></div>';
    if (G.qPieces) h += '<div class="qrow qpc">' + Compteurs.ic('pieces', 20) + '<span>' + T('Pièces à dépenser') + '</span><em>+' + G.qPieces + '</em></div>';
    if (G.tyreSets && !Avant.on()) h += '<div class="qst"><span>' + T('Pneus du départ') + '</span>' + [...new Set(G.tyreSets.map((s) => s.k))].map((k) => { const s = Trains.of(G, k).find((x) => x.on) || Trains.of(G, k)[0]; return '<div class="ts' + (k === G.player.comp ? ' on' : '') + '" data-st="' + k + '" role="button" aria-label="' + T(Tyres.info(k).name) + '" style="--c:' + Tyres.info(k).col + '"><b>' + Tyres.info(k).letter + '</b><small>' + (s.w < 0.005 ? T('neuf') : Math.max(1, Math.round(s.w * 100)) + ' %') + '</small></div>'; }).join('') + '</div>';
    const said = new Set();
    rows.forEach((r) => {
      const s = segOf(r);
      if (info.segs.length > 1 && !said.has(s) && s >= 0 && s < info.last) { said.add(s); h += '<div class="qsep">' + T('Éliminés en {s}', { s: info.segs[s] }) + '</div>'; }
      const gap = s === info.last && r !== pole && isFinite(r.t) && isFinite(pole.t) ? '+' + dec(r.t - pole.t, 3) : '';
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
    if (out || !G.qualy || G.qualy.phase !== 'garage') document.body.classList.toggle('qgar', !!out && BoxQ.peut(G));          // devant ton box : ni compteur ni aide des touches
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
    setT($('qySeg'), Q.segs.length > 1 ? Q.segs[Q.seg].name : T(nom()));
    const left = Q.D - Q.clock, ck = $('qyClock');
    setT(ck, Q.phase === 'break' ? '' : left > 0 ? clk(left) : '🏁'); setC(ck, left > 0 ? '' : 'end');
    setT($('qyTxt'), Q.phase === 'inpit' ? T('Rentrée aux stands') : Q.phase === 'out' ? T(Q.pitOut ? 'Sortie des stands' : 'Tour de sortie') : Q.phase === 'lap' ? fmtTime(me.cur) + (left <= 0 ? ' · ' + T('dernier tour') : '') : Q.phase === 'break' || Q.phase === 'garage' ? T('Au stand') : '');
    const view = Q.phase === 'lap' && me.sec.length ? me : me.last || null;
    for (let k = 0; k < 3; k++) {
      const el = $('qyS' + (k + 1)), v = view && view.sec[k];
      if (v != null) { setT(el, 'S' + (k + 1) + ' ' + dec(v, 3)); setC(el, view.cls[k] || ''); }
      else { setT(el, 'S' + (k + 1)); setC(el, Q.phase === 'lap' && me.sec.length === k ? 'run' : ''); }
    }
    const b = Q.best.get(G.player), pos = myPos(Q, G.player), de = $('qyDelta');
    if (Q.phase === 'lap' && me.bad) { setT(de, T('TOUR ANNULÉ')); setC(de, 'r'); }
    else if (Q.phase === 'lap' && me.delta != null) { setT(de, 'Δ ' + sgn(me.delta)); setC(de, me.delta <= 0 ? 'g' : 'r'); }
    else { setT(de, ''); setC(de, ''); }
    setT($('qyPos'), pos ? 'P' + pos : ''); setT($('qyLast'), t3(me.last && !me.last.bad ? me.last.t : NaN)); setT($('qyBest'), t3(b ? b.t : NaN)); setC($('qyBest'), b && b.t <= Q.obLap ? 'ob' : '');
    setT($('qySkip'), Q.phase === 'break' ? T('CONTINUER') : Q.phase === 'inpit' ? T('PASSER') : Q.gar && Q.phase !== 'garage' && left > 0 ? T('RENTRER') : T('PASSER'));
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
      rows.push({ c, t, pos: i + 1, txt: !isFinite(t) ? '—' : i === 0 ? t3(t) : '+' + dec(t - lead, 3), ko: S.keep > 0 && (Q.clsHp ? !clsKeep(Q, order).has(c) : i >= S.keep), run: onLap.has(c), pit: c === G.player ? Q.phase === 'garage' : !!Q.runs && (!Q.runs.has(c) || Q.runs.get(c).ph === 'wait' || Q.runs.get(c).ph === 'done'), fl: f && f.until > Q.clock ? f.cls : '' });
    });
    for (let i = Q.outs.length - 1; i >= 0; i--) {          // les éliminés, les plus récents d'abord (grisés)
      const o = Q.outs[i];
      for (const c of o.cars) rows.push({ c, pos: rows.length + 1, txt: t3(o.times.get(c)), el: true });
    }
    const left = Q.D - Q.clock;
    return { name: Q.segs.length > 1 ? S.name : T(Q.practice || Soiree.now() ? 'ESSAIS LIBRES' : 'QUALIFS'), clock: Q.phase === 'break' ? T('FIN') : left > 0 ? clk(left) : '🏁', keep: S.keep, rows, tyres: !!Q.gar };          // tyres : format à garage, chacun choisit ses gommes
  }
  /* indications du tableau de bord (Game.formHud, js/15za-joueur.js) */
  function hud(G) {
    const Q = G.qualy, me = Q.me || {}, pos = myPos(Q, G.player);
    return {
      mode: T(nom()) + (Q.segs.length > 1 ? ' · ' + Q.segs[Q.seg].name : ''),
      lap: T(Q.phase === 'out' ? 'TOUR DE SORTIE' : Q.phase === 'lap' ? (me.bad ? 'TOUR ANNULÉ' : 'TOUR CHRONOMÉTRÉ') : Q.phase === 'break' || Q.phase === 'garage' ? 'AU STAND' : nom()),
      cur: Q.phase === 'lap' ? fmtTime(me.cur) : '0:00.0', pos: pos ? 'P' + pos : Q.segs.length > 1 ? Q.segs[Q.seg].name : 'Q', of: pos ? '/' + (Q.phase === 'break' ? Q.res[Q.res.length - 1].order.length : Q.pool.length) : ''
    };
  }

  Object.assign(Qualy, { code, plan, start, practiceWanted, update, render, finish(G, skipped) { if (skipped) skip(G); else closeAll(G, false); }, skip, cont, out, watch, showResults, board, hud });
  document.getElementById('qrList').addEventListener('pointerdown', (e) => { const b = e.target.closest && e.target.closest('[data-st]'); if (!b) return; e.preventDefault(); startTyre(G0, +b.dataset.st); showResults(G0, false, true); });
  /* Entrée pendant l'écran entre deux parties : la suite (avant : « recommencer la course ») */
  const oe = G0.onEnter; G0.onEnter = function () { if (this.qualy && this.qualy.phase === 'break' && !this.paused) { cont(this); return; } if (this.qualy && this.qualy.phase === 'garage') { if (!this.paused) out(this); return; } return oe.apply(this, arguments); };
}

'use strict';
/* =====================================================================
   PRÉVISIONS : la course calculée d'avance, tour par tour (docs/AVANT-COURSE.md)
   - Previ.sky : la pluie et l'humidité de la trajectoire à chaque tour, d'après la PRÉVISION (Weather.fc, A34) :
     mêmes règles que Weather.update (04b-phys.js), mais le ciel réel peut décaler l'averse.
   - Previ.solve : pour chaque pneu de départ et chaque nombre d'arrêts, les meilleurs tours d'arrêt et les meilleures gommes : adhérence
     (gomme, eau, usure) → temps au tour, plus le temps perdu aux stands. Sert à l'écran d'avant-course (15zzzn-avant.js) et au choix des
     adversaires dans les sports où les pneus sont gardés toute la course.
   ===================================================================== */
const Previ = {
  /* un tour prend (1 / adhérence)^alpha fois plus longtemps. Plus on roule vite en moyenne, plus le tour se gagne en ligne droite, où l'adhérence
     compte peu. Mesuré seul en piste, pédales de joueur, sur 26 circuits de 11 catégories : kart 0,22 à 0,33 ; rapides 0,17 à 0,25 (docs/AVANT-COURSE.md) */
  get alpha() { return clamp(0.35 - Previ.v * 0.0021, 0.18, 0.32); },
  SECHE: 5,          // la trajectoire sèche cinq fois plus vite que le reste, au passage des voitures (TrackState, 15zn-matieres.js)
  /* t0 : temps de course déjà passé ; n tours de T secondes. Rend [{ rain, lw }], moyennes de chaque tour */
  sky(t0, n, T) {          // A34 : prévision, pas ciel réel
    const W = Weather, P = W.fc(), dt = 1; let rain = W.rain, wet = W.wet, dry = W.dry, t = t0; const out = [];
    for (let k = 0; k < n; k++) {
      let r = 0, l = 0, m = 0;
      for (let u = 0; u < T; u += dt, t += dt) {
        const target = P.rainAt >= 0 && t >= P.rainAt && t < P.rainEnd ? P.peak : 0; rain += clamp(target - rain, -dt / 25, dt / 18);
        const full = rain > 0.08 ? Math.min(1, rain * 1.15) : 0;
        wet = clamp(wet + (full > wet ? (full - wet) * Math.min(1, dt / 16) : -dt * W.dryRate() * (1 - Math.min(1, rain * 3))), 0, 1);
        dry = wet <= 0 ? 0 : rain > 0.08 ? dry * Math.exp(-dt * rain / 4) : 1 - (1 - dry) * Math.exp(-dt * W.dryRate() * Previ.SECHE);
        r += rain; l += wet * (1 - dry); m++;
      }
      out.push({ rain: r / m, lw: l / m });
    }
    return out;
  },
  /* adhérence d'une gomme usée (w) sur une piste humide (lw), à la vitesse moyenne du tour. L'eau refroidit la gomme (mesuré : slicks −13 % dès 60 %
     d'humidité, pneus pluie −5 % sous le déluge) */
  froid: (C, lw) => (!Phys.temp ? 1 : C.sat ? 1 - 0.055 * lw : 1 - 0.13 * Math.min(1, lw / 0.6)),
  grip(k, lw, w, one) { const C = COMP[k]; return C.grip * compWet(C, lw, Previ.v, Phys.wetK, Phys.aqua, one) * Previ.froid(C, lw) * tireWearGrip(Math.min(1, w)); },
  v: 45,
  /* o : { comps, n, T, sky, wm (usure par tour en Moyennes), loss (s par arrêt), max (arrêts au plus), two (deux gommes sèches), fuel (tours par plein, ou 99) }
     rend, pour chaque départ et chaque nombre d'arrêts possible : { start, n, laps, comps, t, w }, du plus rapide au plus lent */
  solve(o) {          // N-A5 : seuls des pneus pluie montés dispensent des deux gommes (avant : une averse prévue suffisait)
    const N = o.n, bit = (k) => (!o.two ? 0 : Tyres.rain(k) ? 8 : 1 << k), many = (m) => !o.two || (m & 8) || m === 3 || m === 5 || m === 6 || m === 7, one = Sport.of(Game).tyres === 'one' && Game.curDisc.scoring !== 'drift' ? 0.5 : 1, seg = {}, memo = {};
    /* temps cumulés d'un relais commencé au tour s avec la gomme k : S[i] après i tours, W[i] l'usure */
    const run = (k, s) => {
      const id = k * 1000 + s; if (seg[id]) return seg[id]; const S = [0], W = [0], C = COMP[k]; let w = s === 0 && o.w0 ? o.w0[k] || 0 : 0, t = 0;          // usure réelle du train de départ, pas w=0
      for (let i = s; i < N; i++) {
        const lw = o.sky[i].lw, dw = o.wm * C.wear * fond(C, lw);
        t += o.T * Math.pow(1 / Math.max(0.2, Previ.grip(k, lw, w + dw / 2, one)), Previ.alpha); w += dw; S.push(t + (w > 1 ? (w - 1) * (o.lock ? 12 : 40) : 0));          // pneus à la corde : risque de crevaison
        W.push(w);
      }
      return (seg[id] = { S, W });
    };
    const from = (k, s, left, mask) => {          // le meilleur découpage à partir du tour s, en gomme k, avec exactement `left` arrêts
      const id = k + '|' + s + '|' + left + '|' + mask; if (memo[id] !== undefined) return memo[id];
      const R = run(k, s); let b = null;
      if (left === 0) { if (N - s <= o.fuel && many(mask)) b = { t: R.S[N - s], w: R.W[N - s], laps: [], comps: [] }; }
      else for (let e = s + 2; e <= N - 2 && e - s <= o.fuel; e++) for (const c of o.comps) {
        const x = from(c, e, left - 1, mask | bit(c)); if (!x) continue; const t = R.S[e - s] + o.loss + x.t;
        if (!b || t < b.t) b = { t, w: Math.max(R.W[e - s], x.w), laps: [e].concat(x.laps), comps: [c].concat(x.comps) };
      }
      return (memo[id] = b);
    };
    const out = []; for (const k of o.starts || o.comps) for (let a = o.min || 0; a <= o.max; a++) { const x = from(k, 0, a, bit(k)); if (x) out.push(Object.assign({ start: k, n: a }, x)); }          // N-A1 : jamais de plan sous le minimum d'arrêts obligatoire
    return out.sort((a, b) => a.t - b.t);
  },
  /* la course qui attend le joueur */
  race(G) {
    const D = G.curDisc || {}, c = G.player, R = G.race, T = lapRace(Track.def, D), n = Math.max(1, R.laps), lock = Sport.of(G).tyres === 'grid', pits = !lock && Rules.pits();
    const sky = Previ.sky(0, n, T), refuel = Phys.fuel && RaceK.fuel > 0 && !RaceK.noRefuel, plan = Sport.of(G).stops === 'plan';
    const wet = sky.some((x) => x.lw > 0.17), min = pits && RaceK.mstop && R.laps >= 4 ? 1 : 0, max = !pits ? 0 : Math.min(3, Math.max(plan ? RaceK.stints - 1 : 0, wet && Tyres.list().length > 1 ? 1 : 0, min, Tyres.twoDue(G, c) ? 1 : 0) + (plan && n >= 12 ? 1 : 0));          // N-A12 : relais − 1 arrêts suffisent ; N-A1 : min = arrêt obligatoire
    Previ.v = clamp(Track.total / T, 15, 75);
    const per = refuel ? Strat.lapFuel(G, c) : 0, K = Tyres.list(), o = { comps: dryOnly(D.id, Track.def.id) ? K.filter((k) => !Tyres.rain(k)) : K,          // sur un ovale, la course attend la fin de l'averse : pas de pneus pluie
       n, T, sky, w0: Object.fromEntries(K.map((k) => [k, k === c.comp ? c.tire || 0 : G.tyreSets ? Math.min(...Trains.of(G, k).map((s) => s.w), 1) : 0])), wm: RaceK.wear > 0 ? Strat.wmOf(G, c, 1) : 0, loss: pits ? MFD.exitEst(G, c).loss : 0, max: Math.max(max, min), min, two: Tyres.twoDue(G, c), fuel: per > 0 ? Math.floor(FUEL.tank * 0.98 / (per * 1.06)) : 99 };
    if (o.fuel < 99) o.max = Math.max(o.max, Math.ceil(n / Math.max(1, o.fuel)) - 1);
    return Object.assign(o, { lock, pits, refuel, wet });
  },
  /* choix des adversaires quand les pneus sont gardés toute la course : le calcul, avec l'erreur de chacun (3 % du temps au plus, sans tirage : même graine, même course) */
  lockAi(G, o, L) {
    for (const c of G.cars) {
      if (c === G.player || !c.ai || c.absent) continue; let b = null, bt = Infinity;
      for (const x of L) if (!x.n) { const h = (((c.idx * 53 + x.start * 17 + (G.seed % 97)) % 29) / 28 - 0.5) * 0.06, t = x.t * (1 + h * (1 - 0.6 * clamp(c.ai.skill || 0.5, 0, 1))); if (t < bt) { bt = t; b = x.start; } }
      if (b != null && b !== c.comp) { c.comp = b; c.tt = COMP[b].topt - 22; c.compsUsed = new Set([b]); }
    }
  }
};

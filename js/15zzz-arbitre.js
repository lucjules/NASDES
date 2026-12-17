'use strict';
/* =====================================================================================================================
   ANTI-TRICHE DE LA COURSE EN LIGNE
   Le jeu tourne dans le navigateur : personne ne peut empêcher quelqu'un d'écrire dans la console. On fait donc en sorte
   qu'une triche ne serve à rien et qu'elle se voie, avec quatre protections l'une derrière l'autre :
   1. Verrou (chez chacun) : au départ d'une course en ligne, la voiture, la physique, les fonctions de la simulation et
      l'horloge sont relevées ; toute modification pendant la course est annulée aussitôt et signalée. Un jeu accéléré
      (horloge truquée, simulation appelée en double) et une voiture réparée, ravitaillée ou rechaussée hors des stands
      aussi.
   2. Empreinte (toutes les 2 s) : en ligne, tout le monde a la même voiture ; chacun envoie l'empreinte de la sienne et de
      la physique. Une empreinte différente = voiture modifiée, même avant le départ. Plus d'empreinte = protection coupée.
   3. Arbitre (l'hôte juge chaque invité, chaque invité juge l'hôte) : chaque position reçue est comparée à ce que la
      voiture peut faire à cet endroit, au mieux (aspiration, mode moteur, réglages d'arrêt, meilleure gomme, dévers,
      appui) : vitesse, téléportation, avance sur la piste en 1 s et en 5 s (raccourcis), horloge de l'envoyeur (jeu
      accéléré), accélération, virages, temps au tour sous le tour parfait calculé (Line.lapTime). Les seuils viennent de
      courses d'IA dans toutes les catégories et les trois physiques (outil de mesure, avec marge) : un pilote honnête,
      même excellent, n'en approche pas ; un choc isolé ne suffit jamais (il faut des fautes répétées ou une preuve nette).
   4. Sanction : l'hôte disqualifie (DSQ, voiture retirée, aucun point, sorti du championnat), prévient tout le monde,
      exclut le tricheur du salon et refuse son retour. Un hôte qui triche est vu par chaque invité : chez eux il est
      classé DSQ et la course ne compte pas.
   Banc : tools/harness/anti-triche.js (tricheries de console simulées, et des courses honnêtes qui ne doivent rien voir).
   ===================================================================================================================== */
const Arbitre = (() => {
  const NOW = performance.now.bind(performance), clk = () => NOW() / 1000;          // horloge relevée au chargement
  const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); };
  /* copie profonde de données simples (nombres, NaN et Infinity compris ; les fonctions ne sont pas copiées) */
  const copy = (v) => (Array.isArray(v) ? v.map(copy) : v && typeof v === 'object' ? Object.keys(v).reduce((o, k) => { if (typeof v[k] !== 'function') o[k] = copy(v[k]); return o; }, {}) : v);
  /* remet un objet exactement comme sa copie (clés ajoutées retirées) */
  function put(dst, src) {
    if (!dst || typeof dst !== 'object') return;
    for (const k of Object.keys(dst)) if (!(k in src) && typeof dst[k] !== 'function') delete dst[k];
    for (const k of Object.keys(src)) { const v = src[k]; if (v && typeof v === 'object' && dst[k] && typeof dst[k] === 'object') put(dst[k], v); else dst[k] = v; }
    if (Array.isArray(dst) && Array.isArray(src)) dst.length = src.length;
  }
  /* seuils : mesurés sur des courses d'IA (toutes catégories, Arcade et Réaliste, pluie), marge comprise */
  const K = {
    V: 1.06, V2: 1.12, VT: 0.4, VX: 1.25,   // vitesse > 1,06 × la pointe la plus favorable pendant 0,4 s (1 point ; 2 au-delà de 1,12) (IA : 0,97 au plus) ; > 1,25 × sur deux relevés
    TP: 25,                          // téléportation : plus de 25 m d'avance au-delà de ce que permet la vitesse
    P1: 1.25, P5: 1.1,               // avance sur la piste en 1 s / 5 s, rapportée à la pointe (IA : 1,08 et 1,01 au plus, ligne intérieure comprise)
    CLK: 0.06, CLK2: 0.25,           // horloge de l'envoyeur en avance : 6 % sur deux fenêtres de 10 s de suite, ou 25 % sur une seule
    LON: 1.3, LONN: 3,               // accélération sur 1,5 s > 1,3 × la meilleure possible à cette vitesse, 3 fois en 30 s (IA : 1,19 au plus, chocs compris)
    LAT: 1.6, LATF: 0.3, LATN: 40,   // virages : > 1,6 × l'adhérence la plus favorable pendant 30 % des virages sur 20 s (au moins 2 s de virage)
    CR: 1.08, CRN: 3, CRW: 8,        // virages serrés : vitesse au plus lent du virage > 1,08 × celle permise par l'adhérence la plus favorable sur la ligne idéale, 3 virages sur 8 (IA : 0,92)
    LAP: 0.86, LAP2: 0.8,            // tour < 0,86 × le tour parfait calculé (2 points), < 0,8 × (3 points) (IA : 0,93 au plus vite, aspiration comprise)
    HB: 9,                           // plus d'empreinte depuis 9 s alors que les positions arrivent : protection coupée
    SCORE: 3                         // fautes sur 60 s pour disqualifier
  };
  const WHY = { v: 'vitesse impossible', vx: 'vitesse impossible', tp: 'téléportation', p1: 'avance impossible sur la piste', p5: 'avance impossible sur la piste', clk: 'jeu accéléré', lon: 'accélération impossible', lat: 'adhérence impossible', cor: 'adhérence impossible', lap: 'tour impossible', mod: 'jeu modifié pendant la course', spec: 'voiture modifiée', hb: 'protection anti-triche coupée' };
  const why = (k) => T(WHY[k] || WHY.mod);
  let APX = [], on = false, bench = false, G0 = null, refP = null, optLap = 0, mySpec = '', t0 = 0, hbAcc = 0, tick = 0, derby = false, hostBad = '', log = [];
  const W = new Map();          // voitures humaines surveillées : n° global → état

  /* ---------- 1. empreinte et verrou ---------- */
  const specObj = (G) => {
    const p = G.player, P = {};
    for (const k of Object.keys(p.P).sort()) P[k] = typeof p.P[k] === 'number' ? Math.round(p.P[k] * 1e5) / 1e5 : p.P[k];
    return { P, m: Math.round(p.mass * 100) / 100, d: [p.hl, p.hw, p.wb, p.revMax, p.minMass].map((x) => Math.round((x || 0) * 1000) / 1000), ph: CFG.phys, car: CFG.car, tire: CFG.tire, comp: COMP, pu: [PU.ENG, PU.MIX], md: Phys.mode, gk: Track.gripK };
  };
  /* empreinte des réglages du jeu, hors course : envoyée en entrant dans un salon (un jeu pas à jour, ou modifié avant d'entrer,
     ne court pas avec les autres : on lui dit de se mettre à jour) */
  const base = () => fnv(JSON.stringify([CFG.phys, CFG.car, CFG.tire, CFG.carBase, COMP, PU.ENG, PU.MIX]));
  /* les fonctions dont dépend la course (relevées au départ : une fonction remplacée ensuite est remise) */
  const FNS = () => [[window, 'stepCar'], [window, 'carPerf'], [window, 'collideCars'], [window, 'tireTempGrip'], [window, 'aeroF'], [window, 'syncCar'],
    [Game, 'update'], [Game, 'simStep'], [Game, 'progress'], [Game, 'updateRanking'], [Game, 'updateDraft'], [Game, 'carOut'], [Game, 'tow'], [Game, 'replacePlayer'],
    [Track, 'project'], [Track, 'surfaceAt'], [Track, 'wrapDelta'], [Track, 'wrap'], [Track, 'slopeAt'], [Track, 'inPit'], [Track, 'gravelAt'],
    [PU, 'perf'], [Mech, 'perf'], [Mech, 'step'], [Pieces, 'perf'], [Gearbox, 'step'], [AI, 'control'], [CatchUp, 'update'],
    [NetRace, 'pre'], [NetRace, 'post'], [NetRace, 'onState'], [NetRace, 'onFin'], [NetRace, 'onEnd'], [NetRace, 'hostEnd'], [NetCodec, 'encode'], [NetCodec, 'decode'],
    [NetPeer.prototype, 'send'], [NetPeer.prototype, 'sendState'], [NetTrack.prototype, 'push'], [NetTrack.prototype, 'at'], [typeof RTCDataChannel !== 'undefined' ? RTCDataChannel.prototype : null, 'send'], [JSON, 'stringify'],
    [performance, 'now'], [Date, 'now'], [window, 'requestAnimationFrame'], [Math, 'min'], [Math, 'max'], [Math, 'sqrt'], [Math, 'hypot'], [Math, 'exp'], [Math, 'pow']
  ].filter(([o, k]) => o && typeof o[k] === 'function');
  const V = { hits: 0, what: '', fns: [], sig: '', data: null, phys: null, wall: 0, sim: 0, fast: 0, mono: null, warnT: -99 };
  /* les voitures relevées au départ (une voiture reprise par l'IA en cours de course n'en fait pas partie) */
  const sigOf = (cars) => JSON.stringify([cars.map((c) => [c.P, c.mass, c.inertia, c.hl, c.hw, c.wb, c.revMax]), CFG.phys, CFG.car, CFG.tire, COMP, PU.ENG, PU.MIX, Cond.grip, Track.gripK]);
  function lock(G) {
    V.fns = FNS().map(([o, k]) => [o, k, o[k]]);
    const cars = G.cars.filter((c) => !c.net && !c.absent);
    V.data = { cars: cars.map((c) => [c, copy(c.P), c.mass, c.inertia, c.hl, c.hw, c.wb, c.revMax]), ph: copy(CFG.phys), car: copy(CFG.car), tire: copy(CFG.tire), comp: copy(COMP), pu: copy([PU.ENG, PU.MIX]), cond: Cond.grip, gk: Track.gripK };
    V.sig = sigOf(cars); V.phys = copy(Phys);
    V.wall = clk(); V.sim = 0; V.fast = 0;
    const p = G.player; V.mono = { dmg: p.dmg, fuel: p.fuel, tire: p.tire };
  }
  function tamper(G, k) {
    V.hits++; V.what = k;
    log.push({ g: -1, k: 'self:' + k, t: +(clk() - t0).toFixed(1) });
    const t = clk();
    if (t - V.warnT > 5) { V.warnT = t; G.toast(T('Modification du jeu détectée pendant la course en ligne : annulée. Tu es disqualifié.'), 4200); }
    sendHb(G);          // l'hôte (ou les invités) le savent tout de suite
    if (NetRoom.host) disq(G, 0, 'mod');
  }
  /* contrôle du verrou : rapide (fonctions, horloge) à chaque pas, complet 4 fois par seconde */
  function check(G, full) {
    if (!on || !V.data) return;
    for (const f of V.fns) if (f[0][f[1]] !== f[2]) { try { f[0][f[1]] = f[2]; } catch (e) { /* */ } tamper(G, 'fn:' + f[1]); }
    if (!full) return;
    const D = V.data, cars = D.cars.map((x) => x[0]);
    if (sigOf(cars) !== V.sig) {
      for (const [c, P, m, i, hl, hw, wb, rv] of D.cars) { if (!c.P || typeof c.P !== 'object') c.P = {}; put(c.P, P); c.mass = m; c.inertia = i; c.hl = hl; c.hw = hw; c.wb = wb; c.revMax = rv; }
      put(CFG.phys, D.ph); put(CFG.car, D.car); put(CFG.tire, D.tire); put(COMP, D.comp); put(PU.ENG, D.pu[0]); put(PU.MIX, D.pu[1]); Cond.grip = D.cond; Track.gripK = D.gk;
      V.sig = sigOf(cars); tamper(G, 'cfg');
    }
    if (JSON.stringify(Phys) !== JSON.stringify(V.phys)) put(Phys, V.phys);          // un réglage rouvert en course remettait la physique du profil : on garde celle du salon (sans faute)
    const p = G.player, M = V.mono;
    if (p && M && !p.dsq) {
      if (p.pit || (Track.inPit && Track.inPit(p.pj.s, p.pj.lat))) { M.dmg = p.dmg; M.fuel = p.fuel; M.tire = p.tire; }          // réparé, ravitaillé, rechaussé aux stands : normal
      else {
        let bad = '';
        if (p.dmg < M.dmg - 1e-6) { p.dmg = M.dmg; bad = 'dmg'; } else M.dmg = p.dmg;
        if (p.fuel > M.fuel + 0.05) { p.fuel = M.fuel; bad = 'fuel'; } else M.fuel = p.fuel;
        if (p.tire < M.tire - 1e-4) { p.tire = M.tire; bad = 'tire'; } else M.tire = p.tire;
        if (p.ghostT > 3.01) { p.ghostT = 0; bad = 'ghost'; }
        if (bad) tamper(G, bad);
      }
    }
  }
  /* jeu accéléré chez soi : temps simulé contre temps réel, sur 3 s */
  function rate(G, dt) {
    V.sim += dt; const t = clk(), d = t - V.wall;
    if (d < 3) return;
    const r = V.sim / d; V.sim = 0; V.wall = t;
    if (r > 1.2) { if (++V.fast >= 2) { V.fast = 0; tamper(G, 'rate'); } } else V.fast = 0;
  }

  /* ---------- 2. ce que la voiture peut faire au mieux, à un endroit ---------- */
  const oV = { vMax: 0, accel: 0, grip: 0, brake: 0 }, oG = { vMax: 0, accel: 0, grip: 0, brake: 0 };
  const S_V = Object.assign(setupDefaults(), { df: -5, press: 5 }), S_G = Object.assign(setupDefaults(), { df: 5, press: -5 }), S_0 = setupDefaults();
  function caps(w, c, th, vf, out) {
    const pr = w.pr || (w.pr = Object.create(c));
    pr.P = refP || w.P0; pr.dmg = 0; pr.pz = null; pr.tire = 0; pr.fuel = 0; pr.flat = 0; pr.lost = 0; pr.heat = 88; pr.flip = null; pr.boostT = 0; pr.hold = false; pr.capV = 0; pr.grain = 0; pr.sideD = 0; pr.vl = 0;
    pr.eng = 2; pr.mix = 2; if (c.ers != null) { pr.ers = 100; pr.ersMode = 2; } pr.attackT = c.energy != null ? 1 : 0;
    pr.push = w.pu > 0.01 ? 1 : 0; pr.tail = w.ta > 0.01 ? 1 : 0;
    pr.pj = w.pj; pr.vf = vf; pr.th = th; pr.surface = 0;
    pr.draft = Math.min(1.25, w.dr + 0.25); pr.S = w.pit ? S_V : S_0; pr.comp = 1; pr.tt = COMP[1].topt;
    const a = carPerf(pr, oV); out.v = a.vMax;
    out.a = a.accel * Math.max(0.15, 1 - Math.pow(Math.min(1.3, Math.abs(vf) / a.vMax), PH.accelExp));          // la poussée faiblit en approchant de la pointe (comme dans stepCar)
    pr.draft = 0; pr.S = w.pit ? S_G : S_0; let g = 0;
    for (let k = 0; k < COMP.length; k++) { pr.comp = k; pr.tt = COMP[k].topt; g = Math.max(g, carPerf(pr, oG).grip); }
    out.g = g;
  }

  /* ---------- 3. l'arbitre : chaque position reçue d'un humain ---------- */
  function strike(w, k, p, cd, at) {
    if (w.dsq) return;
    const t = at == null ? clk() : at;
    if (cd && w.cd[k] != null && t - w.cd[k] < cd) return; w.cd[k] = t;
    w.sc.push([t, k, p]); while (w.sc.length && t - w.sc[0][0] > 60) w.sc.shift();
    log.push({ g: w.g, k, p, t: +(t - (bench ? w.t0 : t0)).toFixed(1) }); if (log.length > 200) log.shift();
    let sum = 0, top = k, tp = 0; for (const [, kk, pp] of w.sc) { sum += pp; if (pp >= tp) { tp = pp; top = kk; } }
    if (sum >= K.SCORE) decide(w, top);
  }
  const back = (B, t, dtW) => { for (let i = B.length - 1; i >= 0; i--) if (B[i].t <= t - dtW) return i; return -1; };
  const capMax = (B, j, key) => { let m = 0; for (let i = j; i < B.length; i++) if (B[i][key] > m) m = B[i][key]; return m; };
  function feed(t, s, rt) {
    const w = W.get(s.g); if (!w || w.dsq) return;
    const G = G0, c = G.cars[NetRace.loc(s.g)]; if (!c || (!c.net && !bench) || c.absent) return;
    const B = w.buf, prev = B.length ? B[B.length - 1] : null;
    if (prev && !(t > prev.t)) return;
    Track.project(s.x, s.z, w.pj, prev ? prev.s : c.pj.s);
    const f = s.f | 0, idle = !!(f & (NetCodec.F_OUT | NetCodec.F_GONE)), dtp = prev ? t - prev.t : 0;
    if (f & NetCodec.F_PIT) w.pit = true;
    const dec = Math.exp(-dtp / 3);
    w.dr = Math.max(c.draft || 0, w.dr * dec); w.pu = Math.max(c.push || 0, w.pu * dec); w.ta = Math.max(c.tail || 0, w.ta * dec);
    const v = Math.hypot(s.vx, s.vz), vf = s.vx * Math.sin(s.th) + s.vz * Math.cos(s.th), cp = {};
    caps(w, c, s.th, vf, cp);
    const S = { t, rt, x: s.x, z: s.z, s: w.pj.s, cum: 0, v, cv: cp.v, ca: cp.a, cg: cp.g, vp: NaN, ang: NaN };
    if (prev) {
      const dx = s.x - prev.x, dz = s.z - prev.z, dd = Math.hypot(dx, dz), ds = Track.wrapDelta(S.s, prev.s);
      S.cum = prev.cum + ds; if (dd > 0.2) S.ang = Math.atan2(dx, dz);
      const p2 = B.length >= 2 ? B[B.length - 2] : null; if (p2) S.vp = Math.hypot(s.x - p2.x, s.z - p2.z) / (t - p2.t);
      if (!idle && !w.idle) {
        /* téléportation : avance sur la piste au-delà de ce que permet la vitesse (un replacement de côté ne fait pas avancer) */
        if (ds > Math.max(prev.cv, cp.v) * 1.25 * dtp + 6 + K.TP) strike(w, 'tp', 3, 0, rt);
        /* vitesse annoncée */
        const M = w.mx; if (v / cp.v > M.v) M.v = v / cp.v;
        if (v > K.V * cp.v) { w.vT += dtp; w.vM = Math.max(w.vM || 0, v / cp.v); if (w.vT >= K.VT) { strike(w, 'v', w.vM > K.V2 ? 2 : 1, 2, rt); w.vT = 0; w.vM = 0; } } else { w.vT = 0; w.vM = 0; }
        if (v > K.VX * cp.v) { if (w.vx2) strike(w, 'vx', 3, 0, rt); w.vx2 = true; } else w.vx2 = false;
        /* avance sur la piste en 1 s et en 5 s (raccourcis, simulation accélérée) */
        let j = back(B, t, 1); if (j >= 0 && t - B[j].t < 1.6) { const r = (S.cum - B[j].cum) / (t - B[j].t), m = Math.max(capMax(B, j, 'cv'), cp.v); if (r / m > M.p1) M.p1 = r / m; if (r > K.P1 * m) strike(w, 'p1', 1, 2, rt); }
        j = back(B, t, 5); if (j >= 0 && t - B[j].t < 6) { const r = (S.cum - B[j].cum) / (t - B[j].t), m = Math.max(capMax(B, j, 'cv'), cp.v); if (r / m > M.p5) M.p5 = r / m; if (r > K.P5 * m) strike(w, 'p5', 2, 5, rt); }
        if (!derby) {
          /* accélération sur 1,5 s : la plus faible des deux mesures, positions et vitesse annoncée. Un ordinateur qui rame fait
             avancer sa course moins vite que l'horloge (puis reprend) : les positions seules y voyaient de fausses accélérations */
          j = back(B, t, 1.5);
          if (j >= 0 && t - B[j].t < 2.2 && S.vp >= 0 && B[j].vp >= 0) {
            const dT = t - B[j].t, cap = Math.max(1e-3, Math.max(capMax(B, j, 'ca'), cp.a));
            const r = Math.min(S.vp - B[j].vp, S.v - B[j].v) / dT / cap;
            if (r > M.lon) M.lon = r;
            if (r > K.LON) { if (!w.lonOn) { w.lonOn = true; w.lonEv.push(t); } } else if (r < K.LON * 0.8) w.lonOn = false;
            while (w.lonEv.length && t - w.lonEv[0] > 30) w.lonEv.shift();
            if (w.lonEv.length >= K.LONN) { w.lonEv.length = 0; strike(w, 'lon', 3, 0, rt); }
          }
          /* virages : changement de cap de la trajectoire sur 0,5 s × vitesse, contre l'adhérence la plus favorable */
          j = back(B, t, 0.5);
          if (j >= 0 && t - B[j].t < 0.9 && S.ang === S.ang && B[j].ang === B[j].ang) {
            const T0 = t - B[j].t, L = Math.hypot(S.x - B[j].x, S.z - B[j].z), vv = L / T0;
            if (vv > 12) {
              let da = S.ang - B[j].ang; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
              const r = Math.abs(da) / T0 * vv / Math.max(1e-3, Math.max(capMax(B, j, 'cg'), cp.g));
              if (r > M.lat) M.lat = r;
              if (r > 0.45) {
                w.lat.push([t, r > K.LAT ? 1 : 0]); while (w.lat.length && t - w.lat[0][0] > 20) w.lat.shift();
                if (w.lat.length >= K.LATN) { let n = 0; for (const x of w.lat) n += x[1]; if (n / w.lat.length >= K.LATF) { w.lat.length = 0; strike(w, 'lat', 3, 0, rt); } }
              }
            }
          }
          corner(w, S, cp, s.vx * Math.sin(s.th) + s.vz * Math.cos(s.th), rt);
        }
      }
    }
    w.idle = idle; if (idle || !prev) w.cw = null;
    /* horloge de l'envoyeur (jeu accéléré) : le plus petit écart arrivée − envoi par tranche de 2 s ne descend pas si les deux horloges vont au même pas */
    const o = rt - t, bk = Math.floor(rt / 2), CK = w.ck;
    if (!CK.length || CK[CK.length - 1].b !== bk) {
      CK.push({ b: bk, o, rt }); while (CK.length > 30) CK.shift();
      const L = CK.length - 2;          // dernière tranche complète
      if (L >= 5) {
        const a = CK[L], z = CK.find((q) => a.rt - q.rt >= 10 && a.rt - q.rt < 12);
        if (z) {
          const sl = (a.o - z.o) / (a.rt - z.rt); if (-sl > w.mx.clk) w.mx.clk = -sl;
          if (sl < -K.CLK2) strike(w, 'clk', 3, 0, rt);
          else if (sl < -K.CLK) { if (w.clkW && a.rt - w.clkW >= 9.5) strike(w, 'clk', 3, 0, rt); else if (!w.clkW) w.clkW = a.rt; }
          else w.clkW = 0;
        }
      }
    } else if (o < CK[CK.length - 1].o) CK[CK.length - 1].o = o;
    B.push(S); while (B.length && t - B[0].t > 8) B.shift();
  }
  /* vitesse au plus lent de chaque virage serré, contre la vitesse permise par l'adhérence la plus favorable sur le rayon de la ligne idéale :
     la ligne idéale a le plus grand rayon possible ; aller plus vite au sommet demande plus d'adhérence que la voiture n'en a */
  function corner(w, S, cp, vf, rt) {
    if (!APX.length) return;
    let cw = w.cw;
    if (cw) {
      const d = Track.wrapDelta(S.s, cw.a.s);
      if (d < -CW - 5 || S.t - cw.t > 12) { w.cw = null; cw = null; }          // demi-tour, sortie de piste : virage pas jugé
      else if (d > CW) {
        w.cw = null;
        if (cw.n >= 3 && cw.vl < 0.9 * cw.cv) {
          const r = cw.vm / cw.vl, M = w.mx; if (r > M.cor) M.cor = r;
          w.cr.push(r); while (w.cr.length > K.CRW) w.cr.shift();
          const top = w.cr.slice().sort((x, y) => y - x); if (top.length >= K.CRN && top[K.CRN - 1] > M.cor3) M.cor3 = top[K.CRN - 1];
          if (top.length >= K.CRN && top[K.CRN - 1] > K.CR) { w.cr.length = 0; strike(w, 'cor', 3, 0, rt); }
        }
        cw = null;
      } else if (d >= -CW) {
        cw.n++;
        if (S.v < cw.vm) { const a = w.P0.aero || 0, g0 = cp.g / aeroF(a, vf); cw.vm = S.v; cw.vl = cornerSpeed(1, g0, a, cw.a.r); cw.cv = S.cv; }
      }
    }
    if (!cw) {
      for (const a of APX) { const d = Track.wrapDelta(S.s, a.s); if (d >= -CW && d < -CW + 15) { w.cw = { a, n: 0, vm: Infinity, vl: Infinity, cv: 0, t: S.t }; break; } }
    }
  }
  /* temps au tour (mesuré ici, sur les positions reçues) */
  function laps(G) {
    for (const w of W.values()) {
      if (w.dsq || !(w.opt > 0)) continue;
      const c = G.cars[NetRace.loc(w.g)]; if (!c || (!c.net && !bench)) continue;
      if (c.lapIdx !== w.lapIdx) { w.lapIdx = c.lapIdx; if (c.lapIdx >= 1 && isFinite(c.lastLap) && c.lastLap > 0 && c.lastLap < K.LAP * w.opt) strike(w, 'lap', c.lastLap < K.LAP2 * w.opt ? 3 : 2, 0, bench ? G.time : null); }
    }
  }

  /* ---------- empreintes ---------- */
  function sendHb(G) {
    if (!on) return;
    const m = { t: 'ac', h: mySpec, n: V.hits, w: String(V.what).slice(0, 16) };
    if (NetRoom.host) { for (const P of NetRoom.peers.values()) if (P.g > 0 && P.p.open) P.p.send(m); }
    else if (NetRoom.hostPeer && NetRoom.hostPeer.open) NetRoom.hostPeer.send(m);
  }
  function onHb(g, m) {
    const w = W.get(g); if (!w || !on) return;
    w.hbT = clk();
    if (typeof m.h === 'string' && mySpec && m.h !== mySpec) strike(w, 'spec', 3, 30);
    if ((m.n | 0) > 0) strike(w, 'mod', 3, 30);
  }
  function silence(G) {
    const t = clk(); if (t - t0 < 12) return;
    for (const w of W.values()) {
      if (w.dsq) continue;
      const tr = NetRace.tr.get(w.g), c = G.cars[NetRace.loc(w.g)];
      if (!tr || !c || !c.net || netNow() - tr.lastRecv > 2) continue;
      if (t - w.hbT > K.HB) strike(w, 'hb', 3, 30);
    }
  }

  /* ---------- 4. sanction ---------- */
  function mark(G, c, k) {
    if (!c || c.absent) return;
    c.dsq = k || 'mod'; c.out = true; c.finished = false; c.finishPos = 0;
    if (c !== G.player) { c.gone = true; c.group.visible = false; c.net = 0; c._ns = null; c._nsOk = false; c.ctrl = null; c.vx = c.vz = c.w = 0; c.thr = c.brk = 0; }
  }
  function decide(w, k) {
    const G = G0; w.dsq = k;
    if (bench) { log.push({ g: w.g, k: 'dsq:' + k, t: +((w.buf.length ? w.buf[w.buf.length - 1].rt : 0) - w.t0).toFixed(1) }); return; }
    if (NetRoom.host) { disq(G, w.g, k); return; }
    if (w.g === 0) {          // l'hôte triche : chez moi, il est classé DSQ et la course ne compte pas
      hostBad = k; mark(G, G.cars[NetRace.loc(0)], k); NetRace.tr.delete(0); G.updateRanking();
      const n = (NetRace.hum[0] && NetRace.hum[0].n) || T('L\'hôte');
      G.toast(T('🚫 {n} (l\'hôte) triche : {w}. Cette course ne compte pas.', { n, w: why(k) }), 5000);
      sysLine(T('🚫 {n} (l\'hôte) triche : {w}. Course non valable.', { n, w: why(k) }));
    }
  }
  function sysLine(txt) { const R0 = NetRoom; if (R0.on && Array.isArray(R0.chat)) { R0.chat.push({ at: Date.now(), sys: txt }); if (R0.chat.length > 40) R0.chat.splice(0, R0.chat.length - 40); } }
  /* disqualification : g = n° global ; chez l'hôte, elle part à tous et le tricheur est exclu du salon */
  function disq(G, g, k, fromHost) {
    const c = G.cars[NetRace.loc(g)]; if (!c || c.absent || c.dsq) return;
    const w = W.get(g); if (w) w.dsq = k;
    const h = NetRace.hum[g], n = h ? h.n : c.name, me = c === G.player;
    mark(G, c, k); NetRace.tr.delete(g); G.updateRanking();
    if (me) G.toast(T('🚫 Disqualifié : {w}. Triche détectée.', { w: why(k) }), 5000);
    else G.toast(T('🚫 {n} disqualifié : {w}', { n, w: why(k) }), 4200);
    sysLine(T('🚫 {n} disqualifié : {w}', { n, w: why(k) }));
    log.push({ g, k: 'dsq:' + k, t: +(clk() - t0).toFixed(1), by: fromHost ? 'host' : NetRoom.host ? 'me' : 'local' });
    if (!NetRoom.host) return;
    const msg = { t: 'dsq', g, w: k };
    for (const P of NetRoom.peers.values()) if (P.g > 0 && P.p.open) P.p.send(msg);
    if (g === 0) return;
    const P = [...NetRoom.peers.values()].find((x) => x.g === g);
    if (P) {
      NetRoom.ban.ids.add(P.id); if (P.n) NetRoom.ban.names.add(P.n.toLowerCase());
      P.p.send({ t: 'bye', why: 'cheat' }); setTimeout(() => NetRoom.drop(P.id), 400);
    }
  }

  /* ---------- départ, arrêt ---------- */
  /* sommets des virages de la ligne idéale : rayon le plus serré à ±50 m, sous 400 m */
  function apexes() {
    APX = []; if (!Line.ready || !Line.info) return;
    const ds = Line.info.ds, n = Line.info.n, R = new Float64Array(n);
    for (let i = 0; i < n; i++) { const k = Math.abs(Line.kapAt(i * ds)); R[i] = k > 1 / 3000 ? 1 / k : Infinity; }
    const h = Math.max(1, Math.round(50 / ds));
    for (let i = 0; i < n; i++) {
      if (!(R[i] < 400)) continue; let m = true;
      for (let j = -h; j <= h && m; j++) if (j && (R[(i + j + n) % n] < R[i] || (j < 0 && R[(i + j + n) % n] === R[i]))) m = false;
      if (m) APX.push({ s: i * ds, r: R[i] });
    }
  }
  const CW = 25;          // demi-largeur de la fenêtre autour du sommet (m)
  const opt = (P) => { try { return Line.ready ? Line.lapTime(P, 'line', 1) : 0; } catch (e) { return 0; } };
  const mk = (c, g, P) => ({ g, mx: { v: 0, p1: 0, p5: 0, lon: 0, lat: 0, clk: 0, cor: 0, cor3: 0 }, t0: Game.time, P0: copy(P), buf: [], pj: { s: c.pj.s, lat: 0, th: 0, lx: 0, lz: -1, bank: 0 }, sc: [], cd: {}, vT: 0, vx2: false, lonOn: false, lonEv: [], lat: [], ck: [], clkW: 0, dr: 0, pu: 0, ta: 0, pit: false, idle: false, hbT: t0, lapIdx: c.lapIdx, opt: opt(P), dsq: '', pr: null, cw: null, cr: [] });
  function begin() { on = false; bench = false; W.clear(); hostBad = ''; log = []; V.hits = 0; V.what = ''; }
  function arm(G) {
    G0 = G; refP = copy(G.player.P); derby = !!(G.derby || (G.curDisc && G.curDisc.id === 'derby'));
    optLap = opt(refP); apexes();
    mySpec = fnv(JSON.stringify(specObj(G)));
    t0 = clk(); hbAcc = 0; tick = 0; W.clear(); hostBad = '';
    const gs = NetRoom.host ? Object.keys(NetRace.hum).map(Number).filter((g) => g !== NetRace.myG) : [0].filter((g) => g !== NetRace.myG && NetRace.hum[g]);
    for (const g of gs) {
      const c = G.cars[NetRace.loc(g)]; if (!c || c.absent || !c.net) continue;
      W.set(g, mk(c, g, refP));
    }
    lock(G); on = true; bench = false;
  }
  /* banc d'essai (tools/harness/anti-triche.js) : l'arbitre juge des voitures de la course locale, chacune avec sa propre voiture,
     sans verrou ni empreintes ; les relevés arrivent par Arbitre.feed comme ceux du réseau */
  function benchArm(G, gs) {
    G0 = G; refP = null; derby = !!(G.derby || (G.curDisc && G.curDisc.id === 'derby')); t0 = clk(); W.clear(); hostBad = ''; log = []; apexes();
    for (const g of gs) { const c = G.cars[g]; if (c && !c.absent) W.set(g, mk(c, g, c.P)); }
    on = true; bench = true;
  }
  function benchStep(G) { if (on && bench) laps(G); }
  function stop() { on = false; bench = false; W.clear(); V.data = null; V.fns = []; }
  /* après chaque pas de la course en ligne */
  function post(G, dt) {
    if (!on) return;
    check(G, false); rate(G, dt);
    tick += dt; hbAcc += dt;
    if (tick >= 0.25) { tick = 0; check(G, true); laps(G); }
    if (hbAcc >= 2) { hbAcc = 0; sendHb(G); silence(G); }
  }

  /* contre-la-montre (classement du monde) : même relevé au départ ; un record n'est envoyé que si rien n'a bougé depuis */
  let solo = null;
  function soloArm(G) { solo = { fns: FNS().map(([o, k]) => [o, k, o[k]]), sig: sigOf([G.player]), ph: JSON.stringify(Phys) }; }
  function soloOk(G) { return !!solo && solo.fns.every((f) => f[0][f[1]] === f[2]) && sigOf([G.player]) === solo.sig && JSON.stringify(Phys) === solo.ph; }

  return Object.freeze({
    K, why, feed, onHb, disq, mark, begin, arm, stop, post, check, sendHb, benchArm, benchStep, soloArm, soloOk, base,
    get on() { return on; }, get hostBad() { return hostBad; }, get spec() { return mySpec; }, get hits() { return V.hits; }, get log() { return log.slice(); },
    get watched() { return [...W.keys()]; }, get optLap() { return optLap; },
    state(g) { const w = W.get(g); return w ? { dsq: w.dsq, sc: w.sc.map((x) => x[1] + ':' + x[2]), n: w.buf.length, opt: w.opt, mx: w.mx, apx: APX.length } : null; }
  });
})();

/* ---------- branchements ---------- */
{
  const G = Game, R0 = NetRoom, once = {};
  const oops = (k, e) => { if (!once[k]) { once[k] = 1; console.error(e); } };
  R0.ban = { ids: new Set(), names: new Set() };
  const rs = R0.reset; R0.reset = function () { const r = rs.apply(this, arguments); this.ban = { ids: new Set(), names: new Set() }; return r; };
  /* positions reçues : l'arbitre voit chaque relevé accepté (dans l'ordre) */
  const push = NetTrack.prototype.push;
  NetTrack.prototype.push = function (t, s, now) {
    const n = this.buf.length, last = n ? this.buf[n - 1] : null, r = push.call(this, t, s, now);
    if (Arbitre.on && this.buf[this.buf.length - 1] === s && s !== last) { try { Arbitre.feed(t, s, now); } catch (e) { oops('feed', e); } }
    return r;
  };
  /* course : on arme au départ commun, on désarme à la fin */
  const nb = NetRace.begin; NetRace.begin = function () { Arbitre.begin(); return nb.apply(this, arguments); };
  const rl = NetRace.release; NetRace.release = function (Gm) { const was = this.released, r = rl.apply(this, arguments); if (!was && this.released && this.live && !this.ended) { try { Arbitre.arm(Gm); } catch (e) { console.error(e); } } return r; };
  const sp = NetRace.stop; NetRace.stop = function () { Arbitre.stop(); return sp.apply(this, arguments); };
  const or = NetRace.orphan; NetRace.orphan = function () { Arbitre.stop(); return or.apply(this, arguments); };
  const ps = NetRace.post; NetRace.post = function (Gm, dt) { const r = ps.apply(this, arguments); if (Arbitre.on) { try { Arbitre.post(Gm, dt); } catch (e) { oops('post', e); } } return r; };
  /* un disqualifié qui part n'est pas repris par l'IA */
  const hl = NetRace.humanLeft;
  NetRace.humanLeft = function (P) {
    const c = this.live && P && P.g > 0 ? Game.cars[this.loc(P.g)] : null;
    if (c && c.dsq) { (this.left || (this.left = new Set())).add(c.idx); P.g = -1; this.checkGo(); return; }
    return hl.apply(this, arguments);
  };
  /* fin de course : les disqualifiés restent derrière, sans place ni points (l'hôte les marque dans le classement final) */
  const oe = NetRace.onEnd;
  NetRace.onEnd = function (Gm, m) {
    if (m && Array.isArray(m.res)) for (const x of m.res.slice(0, 64)) if (x && x.dsq) { const c = Gm.cars[this.loc(x.g | 0)]; if (c && !c.dsq) Arbitre.mark(Gm, c, 'mod'); }
    const r = oe.apply(this, arguments);
    let any = false; for (const c of Gm.cars) if (c.dsq && !c.absent) { c.finished = false; c.finishPos = 0; c.out = true; any = true; }
    if (any) Gm.updateRanking();
    return r;
  };
  /* messages du salon : empreintes, disqualifications, exclus */
  const hm = R0.hostMsg;
  R0.hostMsg = function (P, m) {
    if (m && m.t === 'hi' && (this.ban.ids.has(P.id) || this.ban.names.has(netNameSan(m.n).toLowerCase()))) { P.p.send({ t: 'bye', why: 'ban' }); setTimeout(() => P.p.close('ban'), 300); return; }
    if (m && m.t === 'hi' && m.v === NET_VER && m.b !== Arbitre.base()) { P.p.send({ t: 'bye', why: 'ver' }); setTimeout(() => P.p.close('ver'), 300); return; }          // réglages du jeu différents : pas la même version
    if (m && m.t === 'ac') { if (P.hi && P.g > 0 && NetRace.live) Arbitre.onHb(P.g, m); return; }
    if (m && m.t === 'dsq') return;          // seul l'hôte disqualifie
    return hm.apply(this, arguments);
  };
  const gm = R0.guestMsg;
  R0.guestMsg = function (m) {
    if (m && m.t === 'ac') { if (NetRace.live) Arbitre.onHb(0, m); return; }
    if (m && m.t === 'dsq') { if (NetRace.live && !Arbitre.hostBad) Arbitre.disq(Game, clamp(m.g | 0, 0, 63), typeof m.w === 'string' && /^[a-z0-9]{1,6}$/.test(m.w) ? m.w : 'mod', true); return; }
    return gm.apply(this, arguments);
  };
  const hg = R0.hostGone;
  R0.hostGone = function (why) {
    const w = this.byeWhy || why, r = hg.apply(this, arguments);
    if (w === 'cheat' || w === 'ban') {
      const t = w === 'ban' ? T('Ce salon t\'a exclu : triche détectée.') : T('Exclu du salon : triche détectée.');
      Online.msg = { t, bad: true }; Game.toast(t, 4200); try { this.redraw(); } catch (e) { /* */ }
    }
    return r;
  };
  /* écrans : DSQ dans la tour, le classement et les résultats */
  const gt = G.gapText; G.gapText = function (c) { if (c && c.dsq) return T('DSQ'); return gt.apply(this, arguments); };
  const dr = G.drawResults;
  G.drawResults = function () {
    const r = dr.apply(this, arguments);
    if (!this.netRun) return r;
    try {
      if (this.player.dsq) $('resTitle').textContent = T('DISQUALIFIÉ');
      const rg = $('resGains'); if (!rg) return r;
      let box = rg.querySelector('.acx');
      const h = Arbitre.hostBad ? '<div class="note bad">' + T('L\'hôte a triché ({w}) : cette course ne compte pas. Il est classé DSQ.', { w: Arbitre.why(Arbitre.hostBad) }) + '</div>' : '';
      if (!h) { if (box) box.remove(); return r; }
      if (!box) { rg.insertAdjacentHTML('afterbegin', '<div class="acx"></div>'); box = rg.querySelector('.acx'); }
      if (box.innerHTML !== h) box.innerHTML = h;
    } catch (e) { /* affichage seulement */ }
    return r;
  };
  /* contre-la-montre : relevé au départ, record refusé chez soi si la voiture ou le jeu ont été modifiés depuis */
  const stt = G.startTT; G.startTT = function () { const r = stt.apply(this, arguments); try { Arbitre.soloArm(this); } catch (e) { oops('solo', e); } return r; };
  const orc = G.olRecord;
  G.olRecord = function (lapTime) {
    if (this.special && this.special.id === 'ta' && Online.me && !Arbitre.soloOk(this)) { this.toast(T('Record non envoyé au classement du monde : jeu modifié pendant le contre-la-montre.'), 3200); return; }
    return orc.apply(this, arguments);
  };
  /* filet : le verrou est aussi contrôlé hors de la simulation (si la boucle de course était remplacée) */
  setInterval(() => { if (Arbitre.on) { try { Arbitre.check(Game, true); } catch (e) { /* */ } } }, 1000);
}

Object.assign(I18N.en, {
  'vitesse impossible': 'impossible speed', 'téléportation': 'teleport', 'avance impossible sur la piste': 'impossible progress on track', 'jeu accéléré': 'sped-up game',
  'accélération impossible': 'impossible acceleration', 'adhérence impossible': 'impossible grip', 'tour impossible': 'impossible lap', 'jeu modifié pendant la course': 'game modified during the race',
  'voiture modifiée': 'modified car', 'protection anti-triche coupée': 'anti-cheat protection disabled',
  'Modification du jeu détectée pendant la course en ligne : annulée. Tu es disqualifié.': 'Game modification detected during the online race: undone. You are disqualified.',
  'L\'hôte': 'The host', '🚫 {n} (l\'hôte) triche : {w}. Cette course ne compte pas.': '🚫 {n} (the host) is cheating: {w}. This race does not count.',
  '🚫 {n} (l\'hôte) triche : {w}. Course non valable.': '🚫 {n} (the host) is cheating: {w}. Race void.',
  '🚫 Disqualifié : {w}. Triche détectée.': '🚫 Disqualified: {w}. Cheating detected.', '🚫 {n} disqualifié : {w}': '🚫 {n} disqualified: {w}',
  'Ce salon t\'a exclu : triche détectée.': 'This room banned you: cheating detected.', 'Exclu du salon : triche détectée.': 'Removed from the room: cheating detected.',
  'Record non envoyé au classement du monde : jeu modifié pendant le contre-la-montre.': 'Record not sent to the world leaderboard: game modified during the time trial.',
  'DSQ': 'DSQ', 'DISQUALIFIÉ': 'DISQUALIFIED', 'L\'hôte a triché ({w}) : cette course ne compte pas. Il est classé DSQ.': 'The host cheated ({w}): this race does not count. They are classified DSQ.'
});

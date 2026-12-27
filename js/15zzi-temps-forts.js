'use strict';
/* =====================================================================
   R10 · TEMPS FORTS : détection pendant la course, ralenti instantané sous neutralisation, résumé télé de 30 à 60 s
   ---------------------------------------------------------------------
   - Moments.tick (appelé par Game.tickSystems) relève le départ, les changements en tête et les dépassements (10 fois par seconde),
     l'arrivée du vainqueur, les arrivées serrées et le meilleur tour de la course ;
   - le cœur appelle Moments.hit (chocs), Moments.crash (voiture hors d'usage, tonneau) et Moments.record (record du circuit) ;
   - chaque temps fort garde un temps absolu du tampon du replay (Replay.abs) : il reste juste quand la plus vieille minute s'en va ;
   - Moments.plan compose le résumé : TOUS les accidents et changements en tête, le départ et l'arrivée, puis les meilleurs
     dépassements, contacts et records jusqu'à ~45 s (60 s au plus : au-delà, les extraits obligatoires raccourcissent) ;
     les extraits qui se chevauchent sont fusionnés ; un accident passe au ralenti (0,5×) quand le temps le permet ;
   - lecture par Replay (clips) : caméras de bord de piste, hélico au départ, poursuite pour tes dépassements ;
   - ralenti instantané : à la neutralisation (voiture de sécurité, VSC) qui suit un accident, « REVOIR » (T, bouton Vue de la
     manette, toucher) le rejoue à 0,5× pendant que la course attend ; réglage « Ralenti sous neutralisation » (non, proposé, auto).
   La détection ne fait que lire l'état de la course : la simulation et son déterminisme ne changent pas.
   ===================================================================== */
const Moments = (() => {
  const MAX = 300, TGT = 45, CAP = 60, MIN = 30;
  const MUST = { lead: 1, crash: 1, start: 1, finish: 1 };
  const PRI = { crash: 9, lead: 8, steward: 8, close: 7, finish: 6, record: 5, start: 5, pass: 4, fl: 3, contact: 2 };
  /* fenêtre d'un extrait autour du temps fort : secondes avant, secondes après */
  const WIN = { start: [0.5, 5.5], finish: [4, 2], lead: [3, 1.5], crash: [2.5, 3], pass: [2.5, 1.5], contact: [2, 2], steward: [3, 2.5], close: [3.5, 1.5], record: [4, 1], fl: [4, 1] };
  let L = [], prev = new Map(), leader = -1, scanT = 0, finN = 0, best = Infinity, started = false, nid = 0;
  const passCool = new Map(), hitCool = new Map();
  let ask = null, asked = new Set(), flagWas = false, askEl = null, capEl = null, padWas = false, capKey = '', hold = false, due = false;          // hold : bouton Vue encore enfoncé après l'appui (il ne doit pas basculer le rétroviseur)
  const live = (c) => c && !c.absent && !c.gone;
  const now = () => Replay.abs;
  const fr = () => typeof I18N === 'undefined' || I18N.lang !== 'en';
  const dec = (v, n) => { const s = v.toFixed(n); return fr() ? s.replace('.', ',') : s; };
  const hex = hex6, esc = escH;
  const who = (c) => (c ? '<i style="background:' + hex(c.color) + '"></i><small>' + c.num + '</small> ' + esc(c.name) : '');
  const recording = (G) => { const R = G.race; return !G.qualy && (R.state === 'green' || (R.state === 'finished' && R.endT <= 4)); };

  function add(m) {
    if (m.t == null) m.t = now(); m.id = ++nid; L.push(m);
    if (L.length > MAX) { let k = -1; for (let i = 0; i < L.length; i++) if (!MUST[L[i].k] && (k < 0 || L[i].sc < L[k].sc)) k = i; L.splice(k >= 0 ? k : 0, 1); }          // le moins intéressant s'en va, jamais un obligatoire
    return m;
  }
  /* flashback (15zzl-flashback.js) : les temps forts d'après l'instant choisi disparaissent ; la question du ralenti se referme */
  const fbState = () => ({ L, prev, leader, scanT, finN, best, started, nid, passCool, hitCool, asked, flagWas });
  function fbSet(o) { L = o.L; leader = o.leader; scanT = o.scanT; finN = o.finN; best = o.best; started = o.started; nid = o.nid; asked = o.asked; flagWas = o.flagWas; ask = null; due = false; showAsk(null); cap(null); }
  const load = (list) => { reset(); L = (list || []).slice(); nid = L.reduce((a, m) => Math.max(a, m.id || 0), 0); };          // replay gardé (js/15zzzo-replays.js)
  function reset() {
    L = []; prev.clear(); passCool.clear(); hitCool.clear(); leader = -1; scanT = 0; finN = 0; best = Infinity; started = false; nid = 0;
    ask = null; asked = new Set(); flagWas = false; padWas = false; due = false; showAsk(null); cap(null);
  }

  /* ---------- détection ---------- */
  function tick(G, dt) {
    if (Replay.on.v || !recording(G)) return;
    const R = G.race, rolling = R.rolling || R.formation, t = now();
    if (!started && R.state === 'green' && !rolling) { started = true; add({ k: 'start', a: (G.order.find(live) || G.player).idx, sc: 5 }); }
    /* arrivées : le vainqueur, et l'écart entre deux voitures qui se suivent sur la ligne (temps interpolé au passage) */
    if ((R.finishCount || 0) > finN) {
      const fin = G.cars.filter((c) => c.finished && c.finishPos > finN && c.finishPos <= R.finishCount).sort((a, b) => a.finishPos - b.finishPos);
      for (const c of fin) {
        const tc = isFinite(c.finishTime) ? t - Math.max(0, G.time - (R.greenTime - (R.tOff || 0) + c.finishTime)) : t;
        if (c.finishPos === 1 && !G.soloRun() && !(G.qm && G.qm.id === 'elim' && c !== G.player)) add({ k: 'finish', a: c.idx, t: tc, sc: 6 });
        const pr = G.cars.find((o) => o.finishPos === c.finishPos - 1), score = G.scoreRace && G.scoreRace();
        if (pr && !score && isFinite(c.finishTime) && isFinite(pr.finishTime)) {
          const gap = c.finishTime - pr.finishTime, me = c === G.player || pr === G.player;
          if (gap >= 0 && ((c.finishPos === 2 && gap < 0.5) || (me && gap < 0.3))) add({ k: 'close', a: pr.idx, b: c.idx, gap, pos: pr.finishPos, t: tc, sc: 8 - gap * 6 + (me ? 2 : 0) });
        }
      }
      finN = R.finishCount;
    }
    if (R.state !== 'green' || rolling || !Sport.of(G).laps) return;          // derby : le classement suit les dégâts, personne n'y double personne
    /* changement en tête, à chaque pas : tous, même aux stands (un aller-retour en roues à roues prolonge le même temps fort) */
    const ld = G.order.find((c) => live(c) && !c.out);
    if (ld) {
      if (leader >= 0 && ld.idx !== leader && G.cars[leader]) {
        const last = L.length && L[L.length - 1].k === 'lead' ? L[L.length - 1] : null, pair = last && ((last.a === ld.idx && last.b === leader) || (last.a === leader && last.b === ld.idx));
        if (pair && t - (last.t2 || last.t) < 4) { last.t2 = t; last.a = ld.idx; last.b = leader; }
        else add({ k: 'lead', a: ld.idx, b: leader, lap: ld.lapNo, pit: !!G.cars[leader].pit, sc: 9 });
      }
      leader = ld.idx;
    }
    scanT -= dt; if (scanT > 0) return; scanT = 0.1;
    /* dépassements en piste (pas sous drapeau jaune, pas aux stands) : une voiture passe devant une autre à moins de 40 m */
    if (R.flag !== 'yellow') for (const c of G.cars) {
      if (!live(c) || c.pit || c.finished || c.out) continue;
      const r0 = prev.get(c.idx); if (r0 == null || c.rank >= r0) continue;
      for (const o of G.cars) {
        if (o === c || !live(o) || o.pit || o.out || o.finished) continue;
        const q0 = prev.get(o.idx); if (q0 == null || !(q0 < r0 && o.rank > c.rank) || Math.abs(c.dist - o.dist) > 40) continue;
        const key = c.idx * 128 + o.idx; if (t - (passCool.get(key) || -99) < 15) continue; passCool.set(key, t);
        if (c.rank === 1) continue;          // déjà un changement en tête
        const me = c === G.player || o === G.player;
        add({ k: 'pass', a: c.idx, b: o.idx, pos: c.rank, lap: c.lapNo, me, sc: 2 + (me ? 4 : 0) + Math.max(0, 6 - c.rank) * 0.5 });
      }
    }
    prev.clear(); for (const c of G.cars) prev.set(c.idx, c.rank);
    /* meilleur tour de la course : un seul temps fort, le dernier */
    if (G.time - R.greenTime > 20 && Sport.of(G).chrono) {
      let bc = null, bt = best; for (const c of G.cars) if (!c.absent && isFinite(c.bestLap) && c.bestLap < bt - 1e-4) { bt = c.bestLap; bc = c; }
      if (bc) { best = bt; const i = L.findIndex((m) => m.k === 'fl'); if (i >= 0) L.splice(i, 1); add({ k: 'fl', a: bc.idx, lt: bt, sc: 3 }); }
      else if (best === Infinity) for (const c of G.cars) if (isFinite(c.bestLap)) best = Math.min(best, c.bestLap);
    }
  }
  /* chocs (Game.processImpacts) : contact entre deux voitures, accident à partir de 13 m/s (le seuil des zones d'incident) */
  function hit(G, ev) {
    if (Replay.on.v || !recording(G)) return;
    const derby = (G.curDisc || {}).id === 'derby';          // au derby, les chocs sont le sport : l'accident, c'est la voiture éliminée
    if (ev.vn >= 13 && !derby) { crash(G, ev.a, 'crash', ev.b, ev.vn); return; }
    if (!ev.b || ev.vn < 6) return;
    const k = Math.min(ev.a.idx, ev.b.idx) * 128 + Math.max(ev.a.idx, ev.b.idx), t = now(); if (t - (hitCool.get(k) || -99) < 5) return; hitCool.set(k, t);
    const me = ev.a === G.player || ev.b === G.player;
    add({ k: 'contact', a: ev.a.idx, b: ev.b.idx, vn: ev.vn, me, sc: 1 + Math.min(3, ev.vn * 0.15) + (me ? 3 : 0) });
  }
  /* accident : la même voiture dans les 6 s, ou un autre accident à moins de 3 s et 150 m, prolonge le même temps fort (carambolage) */
  function crash(G, car, why, other, vn) {
    if (!car || Replay.on.v || !recording(G)) return null;
    const t = now();
    for (let i = L.length - 1; i >= 0 && t - L[i].t < 30; i--) {
      const m = L[i]; if (m.k !== 'crash') continue;
      const end = m.t2 || m.t, same = (m.cars.includes(car.idx) && t - end < 6) || (t - end < 3 && Math.hypot(car.x - m.x, car.z - m.z) < 150);
      if (!same) continue;
      if (!m.cars.includes(car.idx)) m.cars.push(car.idx); if (other && !m.cars.includes(other.idx)) m.cars.push(other.idx);
      m.t2 = t; if (why === 'out') m.out = 1; if (why === 'flip') m.flip = 1; if (car === G.player) m.me = true; m.sc = Math.max(m.sc, 7 + m.cars.length * 0.5 + (m.me ? 3 : 0));
      return m;
    }
    const me = car === G.player || other === G.player;
    return add({ k: 'crash', a: car.idx, cars: other ? [car.idx, other.idx] : [car.idx], x: car.x, z: car.z, vn: vn || 0, out: why === 'out' ? 1 : 0, flip: why === 'flip' ? 1 : 0, lap: car.lapNo, me, sc: 7 + (me ? 3 : 0) });
  }
  /* audit 8 (lot E) : décision des commissaires (Rules.judge) : un temps fort à l'instant du choc, avec un repère dans le replay ; si elle
     te concerne, la proposition « REVOIR » (T, bouton Vue, toucher) rejoue l'incident au ralenti pendant que la course attend */
  function steward(G, r) {
    if (Replay.on.v || !recording(G)) return null;
    const me = r.a === G.player.id || r.b === G.player.id, A = G.cars[r.a], B = r.b >= 0 ? G.cars[r.b] : null; if (!A) return null;
    const m = add({ k: 'steward', a: A.idx, b: B ? B.idx : null, t: r.t, why: r.why, res: r.res, s: r.s, pk: r.k, d: r.d, lap: r.lap, me, sc: (r.res === 'pen' ? 6 : 3) + (me ? 3 : 0) });
    const o = G.profile.opt, mode = o.irep == null ? 1 : o.irep | 0;
    if (me && mode > 0 && !(ask && ask.m.k === 'crash') && !G.qualy && !(typeof Duo !== 'undefined' && Duo.on) && !G.netRun && Replay.available() && inBuf(m)) { ask = { m, until: G.time + 9 }; showAsk(m); }
    return m;
  }
  const penTxt = (m) => (m.res === 'warn' ? T('avertissement') : m.pk === 'dt' ? T('passage par les stands') : m.pk === 'sg' ? T('stop-and-go') : T('{s} s', { s: m.s }));
  function record(G, lapTime) { if (!Replay.on.v && recording(G)) add({ k: 'record', a: G.player.idx, lt: lapTime, me: true, sc: 6 }); }

  /* ---------- résumé ---------- */
  const inBuf = (m) => m.t - Replay.base >= 0 && m.t <= Replay.abs + 0.05;          // jusqu'à l'instant présent : la dernière image enregistrée a jusqu'à 0,13 s de retard, et un accident tombé dans cet écart n'était jamais proposé au ralenti
  function clipOf(G, m, k) {
    const w = WIN[m.k], B = Replay.base, len = Replay.length;
    const t0 = clamp(m.t - B - w[0] * k, 0, len), t1 = clamp((m.t2 || m.t) - B + w[1] * k, 0, len);
    const meP = m.me || m.a === G.player.idx;
    return { t0, t1: Math.max(t1, Math.min(len, t0 + 0.6)), sp: 1, cam: m.k === 'start' ? 'heli' : (m.k === 'pass' || m.k === 'record') && meP ? 'chase' : 'tv', focus: m.a, ms: [m] };
  }
  function merge(cl) {
    cl.sort((a, b) => a.t0 - b.t0); const out = [];
    for (const c of cl) {
      const l = out[out.length - 1];
      if (l && c.t0 <= l.t1 + 0.4) {
        l.t1 = Math.max(l.t1, c.t1); l.ms = l.ms.concat(c.ms);
        const top = l.ms.reduce((a, b) => (PRI[b.k] > PRI[a.k] ? b : a)); l.focus = top.a; l.cam = top.k === 'start' ? 'heli' : l.cam === 'chase' && top.k === 'pass' ? 'chase' : 'tv';
      } else out.push({ t0: c.t0, t1: c.t1, sp: c.sp, cam: c.cam, focus: c.focus, ms: c.ms.slice() });
    }
    return out;
  }
  const total = (cl) => cl.reduce((a, c) => a + (c.t1 - c.t0) / c.sp, 0);
  function plan(G) {
    if (!Replay.available()) return [];
    const len = Replay.length, ok = L.filter(inBuf), must = ok.filter((m) => MUST[m.k]), rest = ok.filter((m) => !MUST[m.k]).sort((a, b) => b.sc - a.sc);
    const dur = (arr, k) => total(merge(arr.map((m) => clipOf(G, m, k))));
    let k = 1; while (k > 0.3 && must.length && dur(must, k) > CAP - 2) k *= 0.9;          // trop d'obligatoires : chaque extrait raccourcit, aucun ne disparaît
    const pick = must.slice();
    for (const m of rest) { if (dur(pick.concat([m]), k) <= TGT) pick.push(m); }
    let cl = merge(pick.map((m) => clipOf(G, m, k)));
    /* trop court : on élargit chaque extrait (jusqu'à toute la course si elle dure moins de 30 s) */
    for (let it = 0; it < 4 && cl.length; it++) {
      const tot = total(cl), want = Math.min(MIN, len); if (tot >= want - 0.05) break;
      const e = (want - tot) / (2 * cl.length);
      for (const c of cl) { c.t0 = Math.max(0, c.t0 - e); c.t1 = Math.min(len, c.t1 + e); }
      cl = merge(cl.map((c) => ({ t0: c.t0, t1: c.t1, sp: c.sp, cam: c.cam, focus: c.focus, ms: c.ms })));
    }
    if (!cl.length) cl = [{ t0: Math.max(0, len - Math.min(len, TGT)), t1: len, sp: 1, cam: 'tv', focus: G.player.idx, ms: [] }];
    /* ralenti sur les accidents quand il reste du temps */
    for (const c of cl.filter((x) => x.ms.some((m) => m.k === 'crash')).sort((a, b) => b.ms.reduce((s, m) => Math.max(s, m.sc), 0) - a.ms.reduce((s, m) => Math.max(s, m.sc), 0))) {
      if (total(cl) + (c.t1 - c.t0) <= CAP) c.sp = 0.5;
    }
    return cl;
  }
  /* un temps fort est-il montré par le résumé ? (banc R10) */
  const covered = (m, cl) => cl.some((c) => m.t - Replay.base >= c.t0 - 1e-3 && (m.t2 || m.t) - Replay.base <= c.t1 + 1e-3);

  /* ---------- textes ---------- */
  function label(G, m) {
    const c = (i) => G.cars[i], A = c(m.a), B = m.b != null ? c(m.b) : null, lap = m.lap > 0 && G.race.laps > 1 ? '<em>' + T('T{n}', { n: m.lap }) + '</em> ' : '';
    switch (m.k) {
      case 'start': return '<u>' + T('LE DÉPART') + '</u>' + esc(Track.def && Track.def.name ? T(Track.def.name) : '');
      case 'lead': return '<u class="w">' + T('CHANGEMENT EN TÊTE') + '</u>' + lap + who(A) + (B ? ' <em>▸</em> ' + who(B) : '');
      case 'pass': return '<u class="bat">' + T('DÉPASSEMENT') + ' · P' + m.pos + '</u>' + lap + who(A) + ' <em>' + T('sur') + '</em> ' + who(B);
      case 'contact': return '<u class="pen">' + T('CONTACT') + '</u>' + who(A) + ' <em>/</em> ' + who(B);
      case 'crash': return '<u class="pen">' + (m.flip ? T('TONNEAU') : m.cars.length >= 3 ? T('CARAMBOLAGE') : m.out ? T('HORS D\'USAGE') : T('ACCIDENT')) + '</u>' + lap + m.cars.slice(0, 3).map((i) => who(c(i))).join(' <em>·</em> ') + (m.cars.length > 3 ? ' <em>+' + (m.cars.length - 3) + '</em>' : '');
      case 'close': return '<u class="chk">' + T('ARRIVÉE SERRÉE') + '</u>' + who(A) + ' <em>' + T('devant') + '</em> ' + who(B) + ' <b>' + dec(m.gap, 3) + ' s</b>';
      case 'record': return '<u class="fl">' + T('RECORD DU CIRCUIT') + '</u>' + who(A) + ' <b>' + fmtTime(m.lt) + '</b>';
      case 'fl': return '<u class="fl">' + T('MEILLEUR TOUR') + '</u>' + who(A) + ' <b>' + fmtTime(m.lt) + '</b>';
      case 'finish': return '<u class="chk">' + T('VICTOIRE') + '</u>' + who(A);
      case 'steward': return '<u class="pen">' + T('COMMISSAIRES') + '</u>' + lap + who(A) + ' <b>' + esc(penTxt(m)) + '</b>' + (m.d && B ? ' <em>' + esc(T(m.d, { v: '#' + B.num })) + '</em>' : ' <em>' + esc(T((Rules.WHY && Rules.WHY[m.why]) || m.why)) + '</em>');
    }
    return '';
  }
  const NAME = { start: 'Départ', lead: 'Changement en tête', pass: 'Dépassement', contact: 'Contact', crash: 'Accident', close: 'Arrivée serrée', record: 'Record du circuit', fl: 'Meilleur tour', finish: 'Victoire', steward: 'Commissaires' };
  function line(G, m) {
    const c = (i) => G.cars[i], A = c(m.a), B = m.b != null ? c(m.b) : null, n = (x) => x ? '#' + x.num + ' ' + x.name : '';
    const what = m.k === 'crash' ? (m.flip ? T('Tonneau') : m.cars.length >= 3 ? T('Carambolage') : m.out ? T('Hors d\'usage') : T('Accident')) : m.k === 'steward' ? T('Commissaires') + ' · ' + penTxt(m) : T(NAME[m.k]);
    const who2 = m.k === 'crash' ? m.cars.slice(0, 2).map((i) => n(c(i))).join(', ') + (m.cars.length > 2 ? ' +' + (m.cars.length - 2) : '')
      : m.k === 'pass' || m.k === 'lead' || m.k === 'close' ? n(A) + (B ? ' ' + T(m.k === 'close' ? 'devant' : 'sur') + ' ' + n(B) : '') : m.k === 'steward' ? n(A) + ' · ' + (m.d && B ? T(m.d, { v: '#' + B.num }) : T((Rules.WHY && Rules.WHY[m.why]) || m.why)) : n(A);          // arrivée serrée : « devant »
    return { what, who: who2, at: fmtTime(Math.max(0, m.t - L.reduce((a, x) => (x.k === 'start' ? x.t : a), L.length ? L[0].t : 0))) };
  }
  /* les temps forts à lister sur l'écran de résultats : les obligatoires d'abord, puis par intérêt ; dans l'ordre de la course */
  /* les n temps forts de la liste des résultats : par importance, au plus 2 du même genre tant qu'il reste d'autres genres (sinon une course à 14 changements en tête ne montrait qu'eux) */
  function top(n) {
    const c = L.filter(inBuf).filter((m) => m.k !== 'start' && m.k !== 'steward').sort((a, b) => (PRI[b.k] - PRI[a.k]) || b.sc - a.sc), out = [], per = {};
    for (const m of c) { if (out.length >= n) break; if ((per[m.k] || 0) >= 2) continue; per[m.k] = (per[m.k] || 0) + 1; out.push(m); }
    for (const m of c) { if (out.length >= n) break; if (!out.includes(m)) out.push(m); }
    return out.sort((a, b) => a.t - b.t);
  }

  /* ---------- lecture : bandeau de l'extrait en cours ---------- */
  function cap(html) {
    if (!capEl) { if (!html) return; capEl = document.createElement('div'); capEl.id = 'hlCap'; capEl.setAttribute('aria-live', 'polite'); document.body.appendChild(capEl); }
    if (!html) { if (capEl.className) { capEl.className = ''; capKey = ''; } return; }
    if (capKey !== html) { capKey = html; capEl.innerHTML = html; capEl.className = 'on'; }
  }
  function capTick(G) {
    if (hold) { const g = Input.firstPad && Input.firstPad(); if (!(g && g.buttons[8] && g.buttons[8].pressed)) hold = false; }
    const P = Replay.P; if (!Replay.on.v || !P.clips) { cap(null); return; }
    const c = P.clips[P.ci]; if (!c) { cap(null); return; }
    const B = Replay.base; let m = null;
    for (const x of (c.ms || []).slice().sort((a, b) => a.t - b.t)) if (x.t - B - WIN[x.k][0] * 0.6 <= P.t) m = x;
    m = m || (c.ms && c.ms[0]) || null;
    const n = P.clips.length, head = P.keep ? '<s>' + T('RALENTI') + '</s>' : '<s>' + T('RÉSUMÉ') + ' · ' + (P.ci + 1) + '/' + n + (c.sp < 1 ? ' · ' + T('ralenti') : '') + '</s>';
    cap(head + (m ? label(G, m) : ''));
  }

  /* ---------- ralenti instantané sous neutralisation ---------- */
  function showAsk(m) {
    if (!m) { if (askEl && askEl.classList.contains('on')) askEl.classList.remove('on'); return; }
    if (!askEl) {
      askEl = document.createElement('div'); askEl.id = 'hlAsk'; askEl.setAttribute('role', 'button'); document.body.appendChild(askEl);
      askEl.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); go(Game); });
    }
    const pad = Input.state && Input.state.pad;
    const A = Game.cars[m.a], B = m.b != null ? Game.cars[m.b] : null;
    askEl.innerHTML = m.k === 'steward' ? '<u>' + T('COMMISSAIRES') + '</u><span>#' + A.num + ' ' + esc(A.name) + ' · <strong>' + esc(penTxt(m)) + '</strong><br><small>' + esc(m.d && B ? T(m.d, { v: '#' + B.num + ' ' + B.name }) : T((Rules.WHY && Rules.WHY[m.why]) || m.why)) + '</small></span><b>' + (pad ? T('Vue') : 'T') + ' · ' + T('REVOIR') + '</b>'
      : '<u>' + T('RALENTI') + '</u><span>' + T(m.cars && m.cars.length >= 3 ? 'Carambolage' : 'Accident') + ' · ' + esc(m.cars.map((i) => '#' + Game.cars[i].num).slice(0, 3).join(' ')) + '</span><b>' + (pad ? T('Vue') : 'T') + ' · ' + T('REVOIR') + '</b>';
    askEl.classList.toggle('stw', m.k === 'steward');
    askEl.classList.add('on');
  }
  function askTick(G, dt) {
    const R = G.race, o = G.profile.opt, mode = o.irep == null ? 1 : o.irep | 0;
    const fl = R.state === 'green' && !R.rolling && !R.formation && ((R.flag === 'yellow' && R.cphase) || !!R.vsc);
    if (fl && !flagWas && mode > 0 && !G.qualy && !(typeof Duo !== 'undefined' && Duo.on) && !G.netRun && Replay.available()) {
      const t = now(), m = L.slice().reverse().find((x) => x.k === 'crash' && t - (x.t2 || x.t) < 20 && inBuf(x) && !asked.has(x.id));
      if (m) { asked.add(m.id); ask = { m, until: G.time + 12 }; if (mode === 2) go(G); else showAsk(m); }
    }
    flagWas = fl;
    if (ask && (G.time > ask.until || (!fl && ask.m.k === 'crash') || G.paused || G.overlayOpen())) { ask = null; showAsk(null); }          // une décision des commissaires reste proposée 9 s, même au vert
    /* bouton Vue de la manette (pris à l'écran du rétroviseur tant que la proposition est affichée) */
    const g = Input.firstPad && Input.firstPad(), b = !!(ask && g && g.buttons[8] && g.buttons[8].pressed);
    if (b && !padWas) { hold = true; due = true; } padWas = b;          // refonte R16 : ouvert au début du pas suivant (openDue), comme la touche T, pas au milieu de celui-ci
    if (hold && !(g && g.buttons[8] && g.buttons[8].pressed)) hold = false;
  }
  /* refonte R16 : la manette est lue pendant le pas de course ; le ralenti demandé au bouton Vue s'ouvre au début du pas suivant
     (Game.update), entre deux pas comme à la touche T. Avant, la fin du pas (règles, incidents, stratégie…) tournait ralenti ouvert,
     et la course ne reprenait pas exactement où elle était (banc temps-forts.js, partie D) */
  function openDue(G) { if (due) { due = false; go(G); } }
  function go(G) {
    if (!ask) return; const m = ask.m; ask = null; showAsk(null);
    const c = clipOf(G, m, 1); c.sp = 0.5; c.cam = 'tv'; if (m.k === 'steward') c.focus = m.b != null ? m.b : m.a;          // commissaires : on suit la victime, la voiture fautive arrive dans le plan
    G.openReplay([c], 'irq');
  }
  function init() {
    Input.setCapture((i) => i === 8 && (!!ask || hold));
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'KeyT' || !ask || e.repeat || Input.learning || (Input.actionOf && Input.actionOf(e.code))) return;
      const tg = e.target; if (tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)) return;
      e.preventDefault(); go(Game);
    });
  }
  return { init, reset, load, tick, hit, crash, steward, record, plan, covered, capTick, askTick, openDue, label, line, top, WIN, MUST, get list() { return L; }, get asking() { return ask; }, get count() { return L.length; }, fbState, fbSet };
})();

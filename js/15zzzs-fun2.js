'use strict';
/* =====================================================================
   9zzzs. FUN PAR DISCIPLINE (volet C) : les formats réels, jouables
   - DRIFT : voir 15zzzs0-drift-jeu.js (formats, leçon, duel, résultats).
   - KART FUN : coupe de 4 courses enchaînées aux points (les objets sont au
     moteur du fun, 15zzzi1-moteur-fun.js).
   - DERBY : minuteur d'agressivité (30 s sans contact = éliminé), prix Mad Dog
     (le plus de contacts), arène qui se resserre après 75 s.
   - MONSTER : freestyle noté et conduit, 100 s au chrono : tremplins, air time,
     backflip au frein en l'air, donuts, combos enchaînés ; les adversaires
     marquent sur les mêmes tremplins. Course rapide : le classement suit le
     score. Carrière : séance d'après-course conduite (15zze-weekend.js).
   - MANCHES : voir 15zze-weekend.js (heats et survie conduites en carrière).
   Hors ligne seulement : en ligne, rien de tout ceci ne s'applique (le salon
   garde ses règles, les objets ne sont pas synchronisés).
   ===================================================================== */
const Fun2 = (() => {
  const G = Game;
  const clamp01 = (x) => clamp(x, 0, 1);
  const isKart = (g) => KartFun.active() && !g.netRun;
  const isMonster = (g) => !!(g.curDisc && g.curDisc.id === 'monster') && !g.special && !g.netRun && !(typeof Duo !== 'undefined' && Duo.on) && (g.mode === 'quick' || (g.mode === 'career' && g.wkRun && g.wkRun.k === 'freestyle'));
  const alive = (c) => !c.absent && !c.gone && !c.out && !c.derbyOut;
  const slide = (c) => { const v = Math.hypot(c.vx, c.vz); return { v, deg: v > 3 ? Math.abs(normAngle(Math.atan2(c.vx, c.vz) - c.th)) * 180 / Math.PI : 0, sgn: v > 3 ? Math.sign(normAngle(Math.atan2(c.vx, c.vz) - c.th)) : 0 }; };

  /* état de la course en cours (remis à zéro à chaque départ) */
  let S = null;
  const fresh = () => ({ drift: new Map(), notes: null, group: null, cupCounted: false, driftCounted: false,
    aggWarn: 0, shrinkSaid: false, passive: new Set(), pairs: new Map(), ramps: [], trick: '', trickT: 0, hudK: '', roles: null, prox: null, proxCrowdT: 0, freeT: 0, freeDone: false });
  /* séries enchaînées (course rapide) */
  let cup = null, cupNext = false;          // coupe kart fun : { round, tracks, pts: Map id->{name,p} }
  const CUP_PTS = [15, 12, 10, 8, 6, 5, 4, 3, 2, 1, 1, 1];

  /* ---------- HUD unique, texte seulement ---------- */
  let hud = null;
  function hudEl() {
    if (hud) return hud;
    hud = document.createElement('div'); hud.id = 'f2Hud'; hud.hidden = true;
    hud.addEventListener('pointerdown', (e) => { e.preventDefault(); G.boost(); });          // toucher = passer le run regardé (téléphone)
    document.body.appendChild(hud); return hud;
  }
  function setHud(txt, hot) {
    const el = hudEl(), k = txt + '|' + (hot | 0); if (S && S.hudK === k) return; if (S) S.hudK = k;
    el.hidden = !txt; el.className = hot === 2 ? 'lec' : hot ? 'hot' : ''; if (txt && el.textContent !== txt) el.textContent = txt;
  }

  /* ================= tremplins du freestyle ================= */
  function clearGroup(g) { if (S && S.group) { g.scene.remove(S.group); S.group = null; } }
  function buildBoxes(g) {
    clearGroup(g); if (!isMonster(g)) return;
    const grp = new THREE.Group(); S.group = grp; g.scene.add(grp);
    const f = {}, put = (mesh, s, lat, y) => { Track.frame(Track.wrap(s), f); mesh.position.set(f.x + f.lx * lat, (Track.heightAt(f.bank, lat) + (Track.hasRelief || Track.bridge ? Track.elevAt(Track.wrap(s)) : 0)) + y, f.z + f.lz * lat); mesh.rotation.y = f.th; grp.add(mesh); return mesh; };
    S.ramps = [0.2, 0.48, 0.76].map((u) => Track.total * u);
    for (const s of S.ramps) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(Track.HW * 1.25, 0.55, 3.4), new THREE.MeshLambertMaterial({ color: 0x8a5a33 }));
      put(m, s, 0, 0.28); m.rotateX(-0.32);          // tremplin en terre, face aux camions
      const lip = new THREE.Mesh(new THREE.BoxGeometry(Track.HW * 1.25, 0.16, 0.5), new THREE.MeshBasicMaterial({ color: 0xffd23f }));
      put(lip, s + 1.6, 0, 0.85);
    }
  }

  /* ================= DERBY : agressivité, Mad Dog, arène ================= */
  const AGG_MAX = 30;
  function derbyContacts(g) {          // appelé avant processImpacts : les chocs voiture-voiture comptent
    if (!g.derby || g.derby.fun || g.race.state !== 'green') return;
    for (const ev of Impacts) {
      if (!ev.b || ev.vn < 2.5) continue;
      const key = Math.min(ev.a.idx, ev.b.idx) * 64 + Math.max(ev.a.idx, ev.b.idx);
      if ((S.pairs.get(key) || -9) > g.time - 1.5) continue;
      S.pairs.set(key, g.time);
      for (const c of [ev.a, ev.b]) if (alive(c)) { c.f2agg = 0; c.f2hits = (c.f2hits || 0) + 1; }
    }
  }
  function derbyTick(g, dt) {
    const R = g.race;
    if (S) for (const c of S.passive) c.derbyWhy = 'passive';          // derbyStep réécrit la cause à l'élimination, même quand la course se termine dans la foulée
    if (!g.derby || g.derby.done || R.state !== 'green') return;
    const t = g.time - R.greenTime, p = g.player;
    const limit = t < 75 ? Track.HW + 3 : Track.HW + 3 + (Track.HW * 0.6 - Track.HW - 3) * clamp01((t - 75) / 75);
    if (t >= 75 && !S.shrinkSaid) { S.shrinkSaid = true; g.toast(T('L\'arène se resserre : reste près de la piste !'), 3200); if (typeof Foule !== 'undefined' && Foule.evt) Foule.evt(g, p.pj.s, 0.85, 4); }
    for (const c of g.cars) {
      if (!alive(c) || c.net) continue;
      c.f2agg = (c.f2agg || 0) + dt;
      const outZone = Math.abs(c.pj.lat) > limit;
      if (outZone && t >= 75) { c.f2shrink = true; if (!c.capV || c.capV > 9) c.capV = 9; }
      else if (c.f2shrink) { c.f2shrink = false; if (c.capV === 9) c.capV = null; }
      if (t > 6 && c.f2agg > AGG_MAX) {
        S.passive.add(c); c.derbyWhy = 'passive'; c.out = true;
        if (c === p) g.toast(T('Éliminé : 30 s sans contact, les commissaires te sortent'), 3400);
        else g.detail(T('{n} éliminé : trop passif', { n: c.tag }), 1600);
      }
    }
    if (alive(p)) {
      const left = Math.max(0, Math.ceil(AGG_MAX - (p.f2agg || 0)));
      if (left <= 10 && left !== S.aggWarn) { S.aggWarn = left; if (left === 10 || left === 5) { g.toast(T('Agressivité : percute quelqu\'un dans {n} s !', { n: left }), 1600); Sound.beep(520, 0.1, 0.2); } }
      const lead = g.cars.filter(alive).sort((a, b) => (b.f2hits || 0) - (a.f2hits || 0))[0];
      setHud((left <= 15 ? T('CONTACT DANS {n} s !', { n: left }) + ' · ' : '') + T('Contacts : {n}', { n: p.f2hits || 0 }) + (lead && (lead.f2hits || 0) > 0 ? ' · ' + T('Mad Dog : {n} ({k})', { n: lead.tag, k: lead.f2hits }) : '') + (t >= 75 ? ' · ' + T('arène resserrée') : ''), left <= 10);
    }
  }
  const madDog = (g) => g.cars.filter((c) => !c.absent).sort((a, b) => (b.f2hits || 0) - (a.f2hits || 0))[0];

  /* ================= MONSTER : freestyle noté, 100 s ================= */
  const FREE_TIME = 100;
  const freeNote = (pts) => Math.min(10, Math.round((pts || 0) / 14) / 10);          // note /10 des juges (1 400 pts = 10, mesuré au banc : les meilleurs IA tournent autour de 1 000-1 400)
  function trickPts(g, c, base, label, kind) {          // combo : figures DIFFÉRENTES enchaînées en moins de 9 s, jusqu'à ×3 (répéter le même saut ne multiplie rien)
    c.f2combo = (c.f2comboT > 0 && kind !== c.f2lastKind ? Math.min(3, (c.f2combo || 1) + 1) : 1); c.f2comboT = 9; c.f2lastKind = kind;
    const pts = Math.round(base * c.f2combo * (S.freeScale || 1)); c.f2score = (c.f2score || 0) + pts;          // échelle du circuit : sur un petit stade les tremplins reviennent toutes les 6 s
    if (c === g.player) { S.trick = label + ' +' + pts + (c.f2combo > 1 ? ' · COMBO ×' + c.f2combo : ''); S.trickT = 2.4; }
    return pts;
  }
  function monsterTick(g, dt) {
    const R = g.race; if (R.state !== 'green') return;
    S.freeT += dt;
    for (const c of g.cars) {
      if (c.absent || c.gone || c.finished) continue;
      c.f2score = c.f2score || 0; c.f2comboT = Math.max(0, (c.f2comboT || 0) - dt); if (!c.f2comboT) c.f2combo = 1;
      const v = Math.hypot(c.vx, c.vz), { deg } = slide(c);
      if (c.f2prevS != null && Math.abs(Track.wrapDelta(c.pj.s, c.f2prevS)) > v * dt * 2 + 3) { c.f2air = null; c.f2prevS = null; }          // voiture reposée ailleurs : elle n'est plus en l'air
      if (!c.f2air && c.f2prevS != null && v > 11 && Math.abs(c.pj.lat) < Track.HW * 0.78) {
        for (const rs of S.ramps) {
          const a = Track.wrapDelta(c.f2prevS, rs), b = Track.wrapDelta(c.pj.s, rs);
          if (a < 0 && b >= 0 && b - a < 30) { c.f2air = { h: 0.15, vy: 3.5 + v * 0.2, t: 0, maxH: 0, pitch: 0 }; if (c === g.player) g.detail(T('En l\'air ! Frein = backflip'), 1400); break; }
        }
      }
      c.f2prevS = c.pj.s;
      if (c.f2air) {
        const A = c.f2air; A.t += dt; A.vy -= 9.81 * dt; A.h += A.vy * dt; A.maxH = Math.max(A.maxH, A.h);
        if (c === g.player && !c.ai && Input.state.brake > 0.3) A.pitch -= 4.4 * dt;
        c.group.position.y += Math.max(0, A.h); c.group.rotation.x += A.pitch;
        if (A.h <= 0) {
          const flip = Math.abs(A.pitch), landed = flip >= 5.2, crashed = !landed && flip > 1.2;
          if (crashed) { c.f2spinT = 1.2; c.f2spinDir = 1; c.capV = 6; c.f2combo = 1; c.f2comboT = 0; if (c === g.player) g.toast(T('Réception ratée : le flip n\'était pas fini !'), 2400); }
          else {
            const aiFlip = c !== g.player && !landed && A.t > 1.1 && hash2(c.idx * 7 + Math.round(g.time), 3) < (c.ai ? c.ai.skill : 0.5) * 0.2;
            trickPts(g, c, Math.round(A.t * 12 + A.maxH * 6) + (landed || aiFlip ? 150 : 0), T(landed || aiFlip ? 'BACKFLIP !' : 'Saut'), landed || aiFlip ? 'flip' : 'jump');
            if (c === g.player && (landed || A.t > 1.3)) { if (typeof Foule !== 'undefined' && Foule.evt) Foule.evt(g, c.pj.s, 0.95, 5); g.detail(S.trick, 2000); }
            else if (aiFlip) g.detail(T('{n} rentre un backflip !', { n: c.tag }), 1600);
          }
          c.f2air = null;
        }
      } else {
        c.f2donutCd = Math.max(0, (c.f2donutCd || 0) - dt);
        if (deg > 48 && v > 4 && v < 13 && Math.abs(c.w) > 0.9 && c.f2donutCd <= 0) {
          c.f2donutT = (c.f2donutT || 0) + dt;
          if (c.f2donutT > 1.4) {
            c.f2donutT = 0; c.f2donutCd = 6; trickPts(g, c, 60, T('DONUT !'), 'donut');
            if (c === g.player) { g.detail(S.trick, 1800); if (typeof Foule !== 'undefined' && Foule.evt) Foule.evt(g, c.pj.s, 0.8, 4); }
          }
        } else c.f2donutT = 0;
        if (c.f2spinT > 0) { c.f2spinT -= dt; c.w = 4.5 * clamp01(c.f2spinT / 0.7); if (c.f2spinT <= 0 && c.capV === 6) c.capV = null; }
      }
    }
    const p = g.player; S.trickT = Math.max(0, S.trickT - dt);
    const lead = g.cars.filter((c) => !c.absent && !c.gone).sort((a, b) => (b.f2score || 0) - (a.f2score || 0))[0];
    const left = Math.max(0, Math.ceil(FREE_TIME - S.freeT));
    setHud(T('FREESTYLE {n} pts', { n: Math.round(p.f2score || 0) }) + ' · ' + dec(freeNote(p.f2score), 1) + '/10 · ' + left + ' s' + (lead && lead !== p ? ' · ' + T('devant : {n} ({k})', { n: lead.tag, k: Math.round(lead.f2score || 0) }) : lead ? ' · ' + T('tu mènes') : '') + (S.trickT > 0 ? ' · ' + S.trick : ''), S.trickT > 0 || left <= 10);
    if (S.freeT >= FREE_TIME && !S.freeDone && !p.finished && !p.out) {
      S.freeDone = true; g.toast(T('Freestyle terminé : les juges ont noté !'), 3000);
      p.finished = true; p.finishPos = 1; p.finishTime = g.time - R.greenTime; g.onPlayerFinish();
    }
  }
  /* classement du freestyle au score (course rapide : médailles et argent suivent ; carrière : lu par 15zze) */
  function monsterFinish(g) {
    if (!isMonster(g) || S.freeClassed) return;
    S.freeClassed = true;
    const rows = g.cars.filter((c) => !c.absent).sort((a, b) => (b.f2score || 0) - (a.f2score || 0));
    rows.forEach((c, i) => { c.finishPos = i + 1; c.rank = i + 1; if (!isFinite(c.finishTime)) c.finishTime = g.time - g.race.greenTime; });
    g.race.finishCount = rows.length;
    g._freeRows = rows.map((c) => ({ id: c.id, pts: Math.round(c.f2score || 0), note: freeNote(c.f2score) }));
  }

  /* ================= départ / pas / règlement ================= */
  function start(g) {
    clearGroup(g); S = fresh(); setHud('', false); g._freeRows = null;
    for (const c of g.cars) {
      c.f2agg = 0; c.f2hits = 0; c.f2score = 0; c.f2air = null; c.f2prevS = null; c.f2donutT = 0; c.f2donutCd = 0; c.f2shrink = false; c.f2combo = 1; c.f2comboT = 0; c.f2lastKind = '';
    }
    buildBoxes(g);
    DriftJeu.start(g);
    if (isKart(g) && cup && g.mode === 'quick') g.toast(T('Coupe kart fun : course {a}/4', { a: cup.round }), 3600);
    if (g.derby && !g.derby.fun) g.toast(T('Derby : 30 s sans contact = éliminé · prix Mad Dog au plus agressif'), 3800);
    if (isMonster(g)) { S.freeScale = clamp(Track.total / 1000, 0.3, 1); g.race.laps = Math.max(g.race.laps, Math.ceil(3400 / Math.max(200, Track.total))); g.toast(T('Freestyle noté, 100 s : tremplins, backflip au frein, donuts, combos'), 4200); }          // assez de tours pour tenir les 100 s : le chrono décide, pas la ligne
  }
  function tick(g, dt) {
    if (!S || !(dt > 0) || g.race.state === 'menu') { if (hud && g.race.state === 'menu') setHud('', false); return; }
    if (typeof Replay !== 'undefined' && Replay.on && Replay.on.v) return;
    if (DriftJeu.on(g)) { if (!g.special && !g.qm) DriftJeu.tick(g, dt, setHud); }
    else if (g.derby && !g.derby.fun) derbyTick(g, dt);
    else if (isMonster(g)) monsterTick(g, dt);
    else setHud('', false);
  }
  function settle(g) {          // après settleQuick : coupe et série drift comptent une fois
    if (isKart(g) && cup && g.mode === 'quick' && !S.cupCounted) {
      S.cupCounted = true;
      for (const c of g.cars) {
        if (c.absent || c.gone) continue;
        const pos = c.finishPos || c.rank || 12, e = cup.pts.get(c.id) || { name: c.name, p: 0, me: c === g.player };
        e.name = c.name; e.p += CUP_PTS[pos - 1] || 1; cup.pts.set(c.id, e);
      }
    }
    DriftJeu.settle(g);
  }
  const cupRows = () => [...cup.pts.values()].sort((a, b) => b.p - a.p);
  const cupNextRace = (g) => isKart(g) && cup && g.mode === 'quick' && cup.round < 4;

  /* ================= résultats ================= */
  function results(g) {
    const rg = $('resGains'); if (!rg || !S) return;
    let h = '';
    const row = (a, b, me) => '<div class="g' + (me ? ' tot' : '') + '"><span>' + a + '</span><em>' + b + '</em></div>';
    if (DriftJeu.on(g)) h = DriftJeu.results(g);
    else if (isKart(g) && cup && g.mode === 'quick') {
      const rows = cupRows(), myRank = rows.findIndex((r) => r.me) + 1;
      h += '<h3>' + T('COUPE KART FUN · {a}/4', { a: cup.round }) + '</h3>' + rows.map((r, i) => row((i + 1) + '. ' + escH(r.name), r.p + ' ' + T('pts'), r.me)).join('');
      h += '<div class="note"><b>' + (cup.round < 4 ? T('Course suivante : {t}', { t: T(TRACKS[cup.tracks[cup.round]].name) }) : myRank === 1 ? T('Tu gagnes la coupe !') : T('Coupe terminée : tu finis {r}.', { r: ord(myRank) })) + '</b></div>';
    } else if (g.derby && !g.derby.fun) {
      const md = madDog(g);
      h += '<h3>' + T('PRIX MAD DOG') + '</h3>' + (md ? row(escH(md.name) + (md === g.player ? ' — ' + T('c\'est toi !') : ''), T('{n} contacts', { n: md.f2hits || 0 }), md === g.player) : '')
        + row(T('Tes contacts'), String(g.player.f2hits || 0)) + (S.passive.size ? '<div class="note">' + T('{n} éliminé(s) pour passivité (30 s sans contact).', { n: S.passive.size }) + '</div>' : '');
    } else if (isMonster(g)) {
      const rows = g.cars.filter((c) => !c.absent && !c.gone).map((c) => ({ name: c.name, me: c === g.player, n: Math.round(c.f2score || 0), note: freeNote(c.f2score) })).sort((a, b) => b.n - a.n);
      h += '<h3>' + T('FREESTYLE NOTÉ') + '</h3>' + rows.map((r, i) => row((i + 1) + '. ' + escH(r.name), r.n + ' ' + T('pts') + ' · ' + dec(r.note, 1) + '/10', r.me)).join('')
        + '<div class="note"><b>' + (rows[0] && rows[0].me ? T('Champion freestyle : c\'est toi !') : T('Champion freestyle : {n}', { n: rows[0] ? escH(rows[0].name) : '' })) + '</b></div>';
    }
    const old = rg.querySelector('.f2res'); if (old) old.remove();
    if (h) { const div = document.createElement('div'); div.className = 'f2res'; div.innerHTML = h; if (DriftJeu.on(g)) rg.prepend(div); else rg.appendChild(div); }
    if (DriftJeu.next(g)) $('againTxt').textContent = T(DriftJeu.series.runs.length < 2 ? 'MANCHE 2 : TU SUIS' : 'LA BELLE');
    else if (cupNextRace(g)) $('againTxt').textContent = T('COUPE : COURSE {a}/4', { a: cup.round + 1 });
  }
  function again(g) {          // bouton principal des résultats : enchaîner coupe / run suivant
    if (DriftJeu.again(g)) return true;
    if (cupNextRace(g)) {
      cup.round++; cupNext = true;
      Save.quick.last.track = cup.tracks[cup.round - 1];
      $('results').classList.remove('on'); g.funGo(); return true;
    }
    return false;
  }

  /* ================= branchements ================= */
  const ms = G.modesStart; G.modesStart = function () { ms.call(this); start(this); };
  const ts = G.tickSystems; G.tickSystems = function (dt) { ts.call(this, dt); tick(this, dt); };
  const pi = G.processImpacts; G.processImpacts = function (dt) { if (S) derbyContacts(this); return pi.call(this, dt); };
  const pf = G.onPlayerFinish; G.onPlayerFinish = function () { if (S) { DriftJeu.finish(this); monsterFinish(this); } return pf.apply(this, arguments); };
  const po = G.onPlayerOut; G.onPlayerOut = function () { if (S) { DriftJeu.finish(this); monsterFinish(this); } return po.apply(this, arguments); };          // abandon : la note du run (zéro si tu abandonnes) et le score freestyle sont figés avant le règlement
  const ac = AI.control; AI.control = function (car, dt, g) { ac(car, dt, g); if (S) DriftJeu.pilote(car, dt, g); };
  const sq = G.settleQuick; G.settleQuick = function () { if (S) monsterFinish(this); const had = !!this.report; sq.call(this); if (!had && S) settle(this); };
  const dr = G.drawResults; G.drawResults = function () { dr.call(this); results(this); };
  const oa = G.onAgain; G.onAgain = function () { if (S && again(this)) return; return oa.call(this); };
  const bt = G.boost; G.boost = function () { if (DriftJeu.spec && this.race.state === 'green' && !this.player.finished) { this.player.finished = true; this.player.finishPos = 2; this.player.finishTime = this.time - this.race.greenTime; this.toast(T('Run passé : les juges notent ce qui a été roulé'), 2600); this.onPlayerFinish(); return; } return bt.call(this); };
  const gt = G.gapText; G.gapText = function (c) { if (this.derby && c.derbyWhy === 'passive') return T('PASSIF'); return gt.call(this, c); };
  const fg = G.funGo; G.funGo = function () {
    if (!cupNext || !cup) {          // nouveau départ depuis le menu : nouvelle coupe, 4 circuits à partir de celui choisi
      const all = DISC.kart.tracks.filter((t) => TRACKS[t]), cur = Save.quick.last.track, i = Math.max(0, all.indexOf(cur));
      cup = { round: 1, tracks: [0, 1, 2, 3].map((k) => all[(i + k) % all.length]), pts: new Map() };
    }
    cupNext = false; return fg.call(this);
  };
  return { get cup() { return cup; }, freeNote, state: () => S };
})();

Object.assign(I18N.en, {
  'Ta manche : {n} tours au volant, son résultat fait la grille de la suite': 'Your heat: {n} laps at the wheel, its result sets the grid for what follows',
  'Ta manche de survie au volant : les survivants partent devant en finale': 'Your survival heat at the wheel: survivors start at the front in the final',
  'La manche ne rapporte ni points ni argent : elle fait la grille de la suite du week-end.': 'The heat pays no points and no money: it sets the grid for the rest of the weekend.',
  'tête-à-queue': 'spin', 'sortie de piste': 'off track', 'gros choc': 'big hit', 'sur le toit': 'on the roof',
  'NOTE {n}/100': 'SCORE {n}/100', 'DUEL GAGNÉ !': 'BATTLE WON!', 
  'KART FUN · COURSE {a}/4': 'KART FUN · RACE {a}/4', 'COUPE · course {a}/4': 'CUP · race {a}/4',
  'L\'arène se resserre : reste près de la piste !': 'The arena is shrinking: stay near the track!',
  'Éliminé : 30 s sans contact, les commissaires te sortent': 'Eliminated: 30s without contact, the officials pull you out',
  '{n} éliminé : trop passif': '{n} eliminated: too passive',
  'Agressivité : percute quelqu\'un dans {n} s !': 'Aggression: hit someone within {n}s!',
  'CONTACT DANS {n} s !': 'CONTACT IN {n}s!', 'Contacts : {n}': 'Contacts: {n}', 'Mad Dog : {n} ({k})': 'Mad Dog: {n} ({k})', 'arène resserrée': 'arena shrinking',
  'En l\'air ! Frein = backflip': 'Airborne! Brake = backflip',
  'Réception ratée : le flip n\'était pas fini !': 'Bad landing: the flip was not finished!',
  'BACKFLIP ! +{n}': 'BACKFLIP! +{n}', 'Saut +{n}': 'Jump +{n}', 'DONUT ! +60': 'DONUT! +60',
  'FREESTYLE {n} pts': 'FREESTYLE {n} pts', 'devant : {n} ({k})': 'leading: {n} ({k})', 'tu mènes': 'you lead',
  'Coupe kart fun : course {a}/4': 'Kart fun cup: race {a}/4',
  'Derby : 30 s sans contact = éliminé · prix Mad Dog au plus agressif': 'Derby: 30s without contact = eliminated · Mad Dog prize for the most aggressive',
  'Freestyle noté : tremplins, air time, backflip au frein, donuts': 'Scored freestyle: ramps, air time, brake backflip, donuts',
  'Total du duel': 'Duel total',
  'Tu gagnes le duel !': 'You win the duel!', 'Duel perdu : la revanche au prochain départ.': 'Duel lost: rematch next time.',
  '(simulé)': '(simulated)',
  'COUPE KART FUN · {a}/4': 'KART FUN CUP · {a}/4', 'Course suivante : {t}': 'Next race: {t}',
  'Tu gagnes la coupe !': 'You win the cup!', 'Coupe terminée : tu finis {r}.': 'Cup over: you finish {r}.',
  'PRIX MAD DOG': 'MAD DOG PRIZE', 'c\'est toi !': 'that\'s you!', '{n} contacts': '{n} contacts', 'Tes contacts': 'Your contacts',
  '{n} éliminé(s) pour passivité (30 s sans contact).': '{n} eliminated for passivity (30s without contact).',
  'FREESTYLE NOTÉ': 'SCORED FREESTYLE', 'Champion freestyle : c\'est toi !': 'Freestyle champion: that\'s you!',
  'Champion freestyle : {n}': 'Freestyle champion: {n}',
  'COUPE : COURSE {a}/4': 'CUP: RACE {a}/4', 'PASSIF': 'PASSIVE',
  'Freestyle noté, 100 s : tremplins, backflip au frein, donuts, combos': 'Scored freestyle, 100s: ramps, brake backflip, donuts, combos',
  'Freestyle terminé : les juges ont noté !': 'Freestyle over: the judges have scored!',
  '{n} rentre un backflip !': '{n} lands a backflip!',
  'BACKFLIP !': 'BACKFLIP!', 'Saut': 'Jump', 'DONUT !': 'DONUT!',
  'SPECTATEUR': 'SPECTATING', 
  'Run passé : les juges notent ce qui a été roulé': 'Run skipped: judges score what was driven'
});

/* surprise v7-E : le klaxon (touche H, remappable). Deux notes, et l'IA juste devant
   se décale un peu pour laisser passer — hors ligne seulement, aucun effet en ligne
   (rien n'est synchronisé) ni sur les performances. */
(() => {
  let cool = 0;
  if (typeof Input !== 'undefined') Input.on('horn', () => {
    const g = Game, p = g.player, now = performance.now();
    if (!p || g.race.state !== 'green' || g.paused || now < cool) return; if (Fun.active() && Fun.usePower(p)) { cool = now + 300; return; }          // mode fun : H lance le pouvoir quand sa jauge est pleine
    cool = now + 700;
    if (typeof Sound !== 'undefined' && Sound.beep) { Sound.beep(392, 0.16, 0.16, 'square'); setTimeout(() => Sound.beep(494, 0.2, 0.16, 'square'), 130); }
    if (g.netRun) return;
    for (const c of g.cars) {
      if (c === p || !c.ai || c.absent || c.gone || c.out || c.finished || c.pit) continue;
      const gap = Track.wrapDelta(c.pj.s, p.pj.s);          /* wrapDelta(a,b)=a-b : positif si elle est devant */
      if (gap > 2 && gap < 16 && Math.abs(c.pj.lat - p.pj.lat) < 3.2) {
        c.ai.baseLat = clamp((c.ai.baseLat || 0) + (c.pj.lat >= p.pj.lat ? 2.4 : -2.4), -Track.HW + 1.5, Track.HW - 1.5);
        c.ai.cool = Math.max(c.ai.cool || 0, 1.2);
      }
    }
  });
  Object.assign(I18N.en, { 'Klaxon': 'Horn' });
})();

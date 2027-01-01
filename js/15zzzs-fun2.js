'use strict';
/* =====================================================================
   9zzzs. FUN PAR DISCIPLINE (volet C) : les formats réels, jouables
   - DRIFT : notation /100 ligne-angle-style (angle, vitesse, ligne, transitions),
     zéro sur spin, sortie de piste ou gros choc ; en course rapide, duel en 2 runs
     lead/chase contre le rival du tableau, One More Time si les totaux sont à
     2 points près, et le tableau des 16 (les 14 autres notes sont simulées,
     annoncées comme telles). En carrière, la note juge le duel du tableau.
   - KART FUN : boîtes d'objets (turbo, bouclier, projectile lent, banane),
     équilibrés par la place (le leader reçoit surtout de la défense), touche
     boost (X) pour utiliser, et coupe de 4 courses enchaînées aux points.
   - DERBY : minuteur d'agressivité (30 s sans contact = éliminé), prix Mad Dog
     (le plus de contacts), arène qui se resserre après 75 s.
   - MONSTER (course rapide) : freestyle noté et conduit : tremplins, air time,
     backflip au frein en l'air, donuts ; les adversaires marquent sur les mêmes
     tremplins. En carrière le freestyle reste simulé (séance d'après-course).
   - MANCHES : voir 15zze-weekend.js (heats et survie conduites en carrière).
   Hors ligne seulement : en ligne, rien de tout ceci ne s'applique (le salon
   garde ses règles, les objets ne sont pas synchronisés).
   ===================================================================== */
const Fun2 = (() => {
  const G = Game;
  const clamp01 = (x) => clamp(x, 0, 1);
  const isDrift = (g) => !!(g.curDisc && g.curDisc.scoring === 'drift') && !g.netRun;
  const isKart = (g) => KartFun.active() && !g.netRun;
  const isMonster = (g) => !!(g.curDisc && g.curDisc.id === 'monster') && g.mode === 'quick' && !g.special && !g.netRun && !(typeof Duo !== 'undefined' && Duo.on);
  const alive = (c) => !c.absent && !c.gone && !c.out && !c.derbyOut;
  const slide = (c) => { const v = Math.hypot(c.vx, c.vz); return { v, deg: v > 3 ? Math.abs(normAngle(Math.atan2(c.vx, c.vz) - c.th)) * 180 / Math.PI : 0, sgn: v > 3 ? Math.sign(normAngle(Math.atan2(c.vx, c.vz) - c.th)) : 0 }; };

  /* état de la course en cours (remis à zéro à chaque départ) */
  let S = null;
  const fresh = () => ({ drift: new Map(), notes: null, boxes: [], projs: [], bananas: [], group: null, cupCounted: false, driftCounted: false,
    aggWarn: 0, shrinkSaid: false, passive: new Set(), pairs: new Map(), ramps: [], trick: '', trickT: 0, hudK: '' });
  /* séries enchaînées (course rapide) */
  let cup = null, cupNext = false;          // coupe kart fun : { round, tracks, pts: Map id->{name,p} }
  let series = null, seriesNext = false;    // duel drift : { runs: [{me, foe, foeName}], foeId }
  const CUP_PTS = [15, 12, 10, 8, 6, 5, 4, 3, 2, 1, 1, 1];
  const ITEMS = { boost: 'Turbo', shield: 'Bouclier', proj: 'Projectile', banana: 'Banane' };

  /* ---------- HUD unique, texte seulement ---------- */
  let hud = null;
  function hudEl() {
    if (hud) return hud;
    hud = document.createElement('div'); hud.id = 'f2Hud'; hud.hidden = true;
    hud.addEventListener('pointerdown', (e) => { e.preventDefault(); G.boost(); });          // toucher = utiliser l'objet (téléphone)
    document.body.appendChild(hud); return hud;
  }
  function setHud(txt, hot) {
    const el = hudEl(), k = txt + '|' + (hot ? 1 : 0); if (S && S.hudK === k) return; if (S) S.hudK = k;
    el.hidden = !txt; el.className = hot ? 'hot' : ''; if (txt && el.textContent !== txt) el.textContent = txt;
  }

  /* ================= DRIFT : notation /100 ================= */
  function driftState(c) { let d = S.drift.get(c); if (!d) { d = { earn: 0, time: 0, zero: false, why: '', trans: 0, sign: 0, spinT: 0, offT: 0, crowdT: 0, crowdCd: 0 }; S.drift.set(c, d); } return d; }
  const noteOf = (d) => (!d || d.zero || d.time < 3 ? 0 : clamp(Math.round(100 * d.earn / d.time * 1.55), 0, 100));
  function driftTick(g, dt) {
    const R = g.race; if (R.state !== 'green') return;
    for (const c of g.cars) {
      if (c.absent || c.gone || c.finished) continue;
      const d = driftState(c), { v, deg, sgn } = slide(c), off = Math.abs(c.pj.lat) > Track.HW + 3;
      d.time += dt; d.crowdCd = Math.max(0, d.crowdCd - dt);
      if (!d.zero) {
        const aq = deg < 12 ? 0 : deg <= 55 ? clamp01((deg - 12) / 18) : clamp01(1 - (deg - 55) / 35);
        const sq = clamp01((v - 10) / 14), lq = 0.55 + 0.45 * clamp01(Math.abs(c.pj.lat) / Math.max(1, Track.HW));
        d.earn += dt * aq * sq * lq;
        if (deg > 18 && sgn && d.sign && sgn !== d.sign) { d.trans++; d.earn += 0.35; }          // transition : le style compte
        if (deg > 18 && sgn) d.sign = sgn;
        d.spinT = deg > 85 && v > 8 ? d.spinT + dt : 0;
        d.offT = off && v > 6 ? d.offT + dt : 0;
        const why = d.spinT > 0.35 ? 'spin' : d.offT > 0.8 ? 'off' : c.impact > 9 ? 'hit' : (c.roof || c.flip) ? 'roof' : '';
        if (why) { d.zero = true; d.why = why; if (c === g.player) g.toast(T('Note annulée : {r}', { r: T(why === 'spin' ? 'tête-à-queue' : why === 'off' ? 'sortie de piste' : why === 'hit' ? 'gros choc' : 'sur le toit') }), 3000); }
      }
      if (c === g.player && !d.zero) {          // la foule se lève sur un gros angle tenu
        d.crowdT = deg > 45 && v > 16 ? d.crowdT + dt : 0;
        if (d.crowdT > 0.8 && d.crowdCd <= 0) { d.crowdCd = 14; d.crowdT = 0; if (typeof Foule !== 'undefined' && Foule.evt) Foule.evt(g, c.pj.s, 0.92, 4.5); g.detail(T('La foule se lève : quel angle !'), 1800); }
      }
    }
    const p = g.player, d = driftState(p), { deg } = slide(p);
    setHud(T('NOTE {n}/100', { n: noteOf(d) }) + ' · ' + Math.round(deg) + '°' + (d.zero ? ' · ' + T('annulée') : d.trans ? ' · ' + T('{n} transitions', { n: d.trans }) : ''), deg > 45);
  }
  /* à l'arrivée : la note remplace les points bruts, le classement juge la note */
  function driftFinish(g) {
    if (!isDrift(g) || S.notes) return;
    S.notes = new Map();
    for (const c of g.cars) {
      if (c.absent || c.gone) continue;
      const d = driftState(c); if (c.out) { d.zero = true; d.why = d.why || 'out'; }
      const n = noteOf(d); S.notes.set(c, n);
      if (c === g.player) DriftScore.pts = n;
      else { const full = g.race.laps * Track.total; c.driftPts = c.finished ? n : n / clamp(full / Math.max(Track.total * 0.5, c.dist || 0), 1, 3); }          // 15zd-modes prorate les points du rival pas encore arrivé : on divise d'avance pour que la note jugée reste la note affichée
    }
  }
  /* tableau des 16 en course rapide : toi et ton rival en vrai, les 14 autres simulés (graine de la course) */
  function driftBoard(g) {
    const rng = mulberry32(((g.seed || 1) ^ 0xf2d1) >>> 0 || 1), rows = [];
    for (const c of g.cars) {
      if (c.gone && !c.absent) { const sk = c.ai ? c.ai.skill : 0.55; rows.push({ name: c.name, me: false, sim: true, n: clamp(Math.round(38 + sk * 48 + (rng() - 0.5) * 16), 5, 97) }); }
      else if (!c.absent && S.notes && S.notes.has(c)) rows.push({ name: c.name, me: c === g.player, sim: false, n: S.notes.get(c) });
    }
    return rows.sort((a, b) => b.n - a.n);
  }

  /* ================= KART FUN : objets + coupe ================= */
  function clearGroup(g) { if (S && S.group) { g.scene.remove(S.group); S.group = null; } }
  function buildBoxes(g) {
    clearGroup(g); S.boxes = []; S.projs = []; S.bananas = [];
    if (!isKart(g) && !isMonster(g)) return;
    const grp = new THREE.Group(); S.group = grp; g.scene.add(grp);
    const f = {}, put = (mesh, s, lat, y) => { Track.frame(Track.wrap(s), f); mesh.position.set(f.x + f.lx * lat, (Track.heightAt(f.bank, lat) + (Track.hasRelief || Track.bridge ? Track.elevAt(Track.wrap(s)) : 0)) + y, f.z + f.lz * lat); mesh.rotation.y = f.th; grp.add(mesh); return mesh; };
    if (isKart(g)) {
      const cols = [0xffd23f, 0x38d6ff, 0xff5c8a, 0x7CFC00];
      [0.16, 0.42, 0.68, 0.9].forEach((u, r) => [-0.52, 0, 0.52].forEach((lf, k) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), new THREE.MeshBasicMaterial({ color: cols[(r + k) % 4], transparent: true, opacity: 0.92 }));
        const s = Track.total * u, lat = lf * Track.HW; put(m, s, lat, 1.05);
        S.boxes.push({ s, lat, mesh: m, cd: 0, y: m.position.y });
      }));
    }
    if (isMonster(g)) {
      S.ramps = [0.2, 0.48, 0.76].map((u) => Track.total * u);
      for (const s of S.ramps) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(Track.HW * 1.25, 0.55, 3.4), new THREE.MeshLambertMaterial({ color: 0x8a5a33 }));
        put(m, s, 0, 0.28); m.rotateX(-0.32);          // tremplin en terre, face aux camions
        const lip = new THREE.Mesh(new THREE.BoxGeometry(Track.HW * 1.25, 0.16, 0.5), new THREE.MeshBasicMaterial({ color: 0xffd23f }));
        put(lip, s + 1.6, 0, 0.85);
      }
    }
  }
  function rollItem(c) {
    const r = hash2(c.idx * 13 + (c.f2pick || 0) * 7, (c.lapNo || 1) * 31 + (cup ? cup.round : 0)), rank = c.rank || 6;
    const tab = rank <= 2 ? [['banana', 0.4], ['shield', 0.75], ['boost', 0.95], ['proj', 1]]
      : rank <= 6 ? [['boost', 0.35], ['banana', 0.6], ['shield', 0.8], ['proj', 1]]
      : [['boost', 0.45], ['proj', 0.8], ['shield', 0.9], ['banana', 1]];
    return tab.find((x) => r < x[1])[0];
  }
  function spinCar(g, c, dur, by) {
    if (c.f2shieldT > 0) { c.f2shieldT = 0; if (c === g.player) g.toast(T('Bouclier : objet bloqué !'), 1800); return false; }
    c.f2spinT = dur; c.f2spinDir = hash2(c.idx, Math.floor(g.time * 10)) < 0.5 ? -1 : 1; c.capV = 7;
    if (c === g.player) { g.toast(T(by === 'banana' ? 'Banane ! Tu pars en tête-à-queue' : 'Touché par un projectile !'), 2000); if (g.rumble) g.rumble('hit', 0.7, 220); }
    return true;
  }
  function useItem(g, c) {
    const it = c.f2item; if (!it || c.out || c.finished) return false;
    c.f2item = null;
    if (it === 'boost') { KartFun.boost(c, 1.15); if (c === g.player) Sound.beep(660, 0.16, 0.2); }
    else if (it === 'shield') { c.f2shieldT = 9; if (c === g.player) g.toast(T('Bouclier actif'), 1500); }
    else if (it === 'banana') {
      const sn = Math.sin(c.th), cs = Math.cos(c.th);
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe135 }));
      m.position.set(c.x - sn * 2.4, c.y + 0.45, c.z - cs * 2.4); if (S.group) S.group.add(m);
      S.bananas.push({ x: m.position.x, z: m.position.z, mesh: m, owner: c, t: 25, grace: 2 });
    } else if (it === 'proj') {
      const sn = Math.sin(c.th), cs = Math.cos(c.th), v = Math.min(36, Math.hypot(c.vx, c.vz) + 13);
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff4040 }));
      m.position.set(c.x + sn * 2.6, c.y + 0.7, c.z + cs * 2.6); if (S.group) S.group.add(m);
      S.projs.push({ x: m.position.x, z: m.position.z, vx: sn * v, vz: cs * v, mesh: m, owner: c, t: 6, grace: 0.6 });
      if (c === g.player) Sound.beep(880, 0.12, 0.18);
    }
    return true;
  }
  function kartTick(g, dt) {
    const R = g.race, green = R.state === 'green';
    for (const b of S.boxes) {
      b.cd = Math.max(0, b.cd - dt); b.mesh.visible = b.cd <= 0;
      if (b.mesh.visible) { b.mesh.rotation.y += dt * 2.4; b.mesh.position.y = b.y + Math.sin(g.time * 3 + b.s) * 0.16; }
    }
    for (const c of g.cars) {
      if (c.absent || c.gone) continue;
      c.f2shieldT = Math.max(0, (c.f2shieldT || 0) - dt);
      if (c.f2shieldMesh) c.f2shieldMesh.visible = c.f2shieldT > 0;
      if (c.f2spinT > 0) { c.f2spinT -= dt; c.w = c.f2spinDir * 5.2 * clamp01(c.f2spinT / 0.7); if (c.f2spinT <= 0 && c.capV === 7) c.capV = null; }
      if (!green || c.out || c.finished || c.net) continue;
      if (!c.f2item) for (const b of S.boxes) {
        if (b.cd > 0) continue;
        if (Math.abs(Track.wrapDelta(c.pj.s, b.s)) < 2.3 && Math.abs(c.pj.lat - b.lat) < 1.9 && Math.hypot(c.vx, c.vz) > 3) {
          b.cd = 7; c.f2pick = (c.f2pick || 0) + 1; c.f2item = rollItem(c); c.f2useT = 0.8 + hash2(c.idx, c.f2pick * 17) * 2.4;
          if (c === g.player) { g.toast(T('Objet : {n} — touche X pour l\'utiliser', { n: T(ITEMS[c.f2item]) }), 2400); Sound.beep(990, 0.1, 0.18); }
          break;
        }
      } else if (c !== g.player || c.ai) {          // les adversaires utilisent leurs objets, sans tirer dans le vide
        c.f2useT -= dt;
        if (c.f2useT <= 0) {
          const ahead = g.cars.some((o) => o !== c && alive(o) && Track.wrapDelta(o.pj.s, c.pj.s) > 4 && Track.wrapDelta(o.pj.s, c.pj.s) < 55);
          const behind = g.cars.some((o) => o !== c && alive(o) && Track.wrapDelta(c.pj.s, o.pj.s) > 2 && Track.wrapDelta(c.pj.s, o.pj.s) < 26);
          if (c.f2item === 'proj' && !ahead) c.f2useT = 0.7;
          else if (c.f2item === 'banana' && !behind && c.f2useT > -3) c.f2useT = 0.7;
          else useItem(g, c);
        }
      }
    }
    /* projectiles lents, légèrement guidés vers la voiture devant */
    for (let i = S.projs.length - 1; i >= 0; i--) {
      const p = S.projs[i]; p.t -= dt; p.grace -= dt;
      let tgt = null, bd = 70;
      for (const o of g.cars) { if (o === p.owner || !alive(o)) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; tgt = o; } }
      if (tgt && bd > 3) { const want = Math.atan2(tgt.x - p.x, tgt.z - p.z), cur = Math.atan2(p.vx, p.vz), turn = clamp(normAngle(want - cur), -1.1 * dt, 1.1 * dt), v = Math.hypot(p.vx, p.vz), a = cur + turn; p.vx = Math.sin(a) * v; p.vz = Math.cos(a) * v; }
      p.x += p.vx * dt; p.z += p.vz * dt; p.mesh.position.x = p.x; p.mesh.position.z = p.z;
      let dead = p.t <= 0;
      if (!dead && p.grace <= 0) for (const o of g.cars) {
        if (o === p.owner || !alive(o) || o.finished) continue;
        if (Math.hypot(o.x - p.x, o.z - p.z) < 1.7) { spinCar(g, o, 1.15, 'proj'); dead = true; break; }
      }
      if (dead) { if (S.group) S.group.remove(p.mesh); S.projs.splice(i, 1); }
    }
    for (let i = S.bananas.length - 1; i >= 0; i--) {
      const b = S.bananas[i]; b.t -= dt; b.grace -= dt; b.mesh.rotation.y += dt * 3;
      let dead = b.t <= 0;
      if (!dead) for (const o of g.cars) {
        if (!alive(o) || o.finished || (o === b.owner && b.grace > 0)) continue;
        if (Math.hypot(o.x - b.x, o.z - b.z) < 1.5) { spinCar(g, o, 0.95, 'banana'); dead = true; break; }
      }
      if (dead) { if (S.group) S.group.remove(b.mesh); S.bananas.splice(i, 1); }
    }
    const p = g.player;
    if (green && !p.finished && !p.out) setHud(p.f2item ? T('OBJET : {n} (X)', { n: T(ITEMS[p.f2item]).toUpperCase() }) : p.f2shieldT > 0 ? T('BOUCLIER {n} s', { n: Math.ceil(p.f2shieldT) }) : cup ? T('COUPE · course {a}/4', { a: cup.round }) : '', !!p.f2item);
  }

  /* ================= DERBY : agressivité, Mad Dog, arène ================= */
  const AGG_MAX = 30;
  function derbyContacts(g) {          // appelé avant processImpacts : les chocs voiture-voiture comptent
    if (!g.derby || g.race.state !== 'green') return;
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

  /* ================= MONSTER : freestyle noté ================= */
  function monsterTick(g, dt) {
    const R = g.race; if (R.state !== 'green') return;
    for (const c of g.cars) {
      if (c.absent || c.gone || c.finished) continue;
      c.f2score = c.f2score || 0;
      const v = Math.hypot(c.vx, c.vz), { deg } = slide(c);
      /* tremplin franchi en roulant : décollage */
      if (!c.f2air && c.f2prevS != null && v > 11 && Math.abs(c.pj.lat) < Track.HW * 0.78) {
        for (const rs of S.ramps) {
          const a = Track.wrapDelta(c.f2prevS, rs), b = Track.wrapDelta(c.pj.s, rs);
          if (a < 0 && b >= 0 && b - a < 30) { c.f2air = { h: 0.15, vy: 3.5 + v * 0.2, t: 0, maxH: 0, pitch: 0 }; if (c === g.player) g.detail(T('En l\'air ! Frein = backflip'), 1400); break; }
        }
      }
      c.f2prevS = c.pj.s;
      if (c.f2air) {
        const A = c.f2air; A.t += dt; A.vy -= 9.81 * dt; A.h += A.vy * dt; A.maxH = Math.max(A.maxH, A.h);
        if (c === g.player && !c.ai && Input.state.brake > 0.3) A.pitch -= 4.4 * dt;          // backflip au frein, comme en vrai on joue de l'inertie
        c.group.position.y += Math.max(0, A.h); c.group.rotation.x += A.pitch;
        if (A.h <= 0) {
          const flip = Math.abs(A.pitch), landed = flip >= 5.2, crashed = !landed && flip > 1.2;
          if (crashed) { c.f2spinT = 1.2; c.f2spinDir = 1; c.capV = 6; if (c === g.player) g.toast(T('Réception ratée : le flip n\'était pas fini !'), 2400); }
          else {
            const pts = Math.round(A.t * 12 + A.maxH * 6) + (landed ? 150 : 0);
            c.f2score += pts;
            if (c === g.player) { S.trick = landed ? T('BACKFLIP ! +{n}', { n: pts }) : T('Saut +{n}', { n: pts }); S.trickT = 2.4; if (landed || A.t > 1.3) { if (typeof Foule !== 'undefined' && Foule.evt) Foule.evt(g, c.pj.s, 0.95, 5); g.detail(S.trick, 2000); } }
          }
          c.f2air = null;
        }
      } else {
        /* donut : travers, lent, ça tourne sur place */
        c.f2donutCd = Math.max(0, (c.f2donutCd || 0) - dt);
        if (deg > 48 && v > 4 && v < 13 && Math.abs(c.w) > 0.9 && c.f2donutCd <= 0) {
          c.f2donutT = (c.f2donutT || 0) + dt;
          if (c.f2donutT > 1.4) {
            c.f2donutT = 0; c.f2donutCd = 6; c.f2score += 60;
            if (c === g.player) { S.trick = T('DONUT ! +60'); S.trickT = 2.4; g.detail(S.trick, 1800); if (typeof Foule !== 'undefined' && Foule.evt) Foule.evt(g, c.pj.s, 0.8, 4); }
          }
        } else c.f2donutT = 0;
        if (c.f2spinT > 0) { c.f2spinT -= dt; c.w = 4.5 * clamp01(c.f2spinT / 0.7); if (c.f2spinT <= 0 && c.capV === 6) c.capV = null; }
      }
    }
    const p = g.player; S.trickT = Math.max(0, S.trickT - dt);
    const lead = g.cars.filter((c) => !c.absent && !c.gone).sort((a, b) => (b.f2score || 0) - (a.f2score || 0))[0];
    setHud(T('FREESTYLE {n} pts', { n: Math.round(p.f2score || 0) }) + (lead && lead !== p ? ' · ' + T('devant : {n} ({k})', { n: lead.tag, k: Math.round(lead.f2score || 0) }) : lead ? ' · ' + T('tu mènes') : '') + (S.trickT > 0 ? ' · ' + S.trick : ''), S.trickT > 0);
  }

  /* ================= départ / pas / règlement ================= */
  function start(g) {
    clearGroup(g); S = fresh(); setHud('', false);
    for (const c of g.cars) {
      c.f2item = null; c.f2shieldT = 0; c.f2spinT = 0; c.f2pick = 0; c.f2agg = 0; c.f2hits = 0; c.f2score = 0; c.f2air = null; c.f2prevS = null; c.f2donutT = 0; c.f2donutCd = 0; c.f2shrink = false;
      if (c.f2shieldMesh) c.f2shieldMesh.visible = false;
    }
    if (isKart(g)) for (const c of g.cars) {
      if (!c.f2shieldMesh && c.group) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1.35, 14, 10), new THREE.MeshBasicMaterial({ color: 0x38d6ff, transparent: true, opacity: 0.28, depthWrite: false }));
        m.position.y = 0.7; m.visible = false; c.group.add(m); c.f2shieldMesh = m;
      }
    }
    buildBoxes(g);
    if (isDrift(g) && g.mode === 'quick' && !g.special) g.toast(series && series.runs.length ? T('Run {n} : rôles inversés, à toi de chasser', { n: series.runs.length + 1 }) : T('Duel en 2 runs : note /100, zéro sur spin ou sortie'), 3600);
    if (isKart(g) && cup && g.mode === 'quick') g.toast(T('Coupe kart fun : course {a}/4 — boîtes d\'objets en piste, touche X', { a: cup.round }), 3600);
    if (g.derby) g.toast(T('Derby : 30 s sans contact = éliminé · prix Mad Dog au plus agressif'), 3800);
    if (isMonster(g)) g.toast(T('Freestyle noté : tremplins, air time, backflip au frein, donuts'), 3800);
  }
  function tick(g, dt) {
    if (!S || !(dt > 0) || g.race.state === 'menu') { if (hud && g.race.state === 'menu') setHud('', false); return; }
    if (typeof Replay !== 'undefined' && Replay.on && Replay.on.v) return;
    if (isDrift(g)) driftTick(g, dt);
    else if (isKart(g)) kartTick(g, dt);
    else if (g.derby) derbyTick(g, dt);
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
    if (isDrift(g) && series && !S.driftCounted && S.notes) {
      S.driftCounted = true;
      const foe = g.cars.find((c) => c !== g.player && !c.absent && !c.gone);
      series.runs.push({ me: S.notes.get(g.player) || 0, foe: foe ? S.notes.get(foe) || 0 : 0, foeName: foe ? foe.name : '' });
      if (foe) series.foeId = foe.id;
    }
  }
  const cupRows = () => [...cup.pts.values()].sort((a, b) => b.p - a.p);
  const seriesTotals = () => series ? series.runs.reduce((o, r) => ({ me: o.me + r.me, foe: o.foe + r.foe }), { me: 0, foe: 0 }) : { me: 0, foe: 0 };
  const driftNext = (g) => isDrift(g) && g.mode === 'quick' && !g.special && series && (series.runs.length < 2 || Math.abs(seriesTotals().me - seriesTotals().foe) <= 2);
  const cupNextRace = (g) => isKart(g) && cup && g.mode === 'quick' && cup.round < 4;

  /* ================= résultats ================= */
  function results(g) {
    const rg = $('resGains'); if (!rg || !S) return;
    let h = '';
    const row = (a, b, me) => '<div class="g' + (me ? ' tot' : '') + '"><span>' + a + '</span><em>' + b + '</em></div>';
    if (isDrift(g) && S.notes) {
      const me = S.notes.get(g.player) || 0, d = driftState(g.player);
      h += '<h3>' + T('NOTE DE DRIFT') + '</h3>' + row(T('Ta note (ligne · angle · style)'), me + '/100' + (d.zero ? ' · ' + T('annulée') : ''), true);
      if (series && series.runs.length) {
        const t = seriesTotals();
        series.runs.forEach((r, i) => { h += row(T('Run {n} contre {f}', { n: i + 1, f: escH(r.foeName) }), r.me + ' – ' + r.foe); });
        h += row(T('Total du duel'), t.me + ' – ' + t.foe, true);
        h += '<div class="note"><b>' + (series.runs.length < 2 ? T('Run 2 : rôles inversés, le duel se joue là.') : Math.abs(t.me - t.foe) <= 2 ? T('ONE MORE TIME : totaux à 2 points près, un run de plus !') : t.me > t.foe ? T('Tu gagnes le duel !') : T('Duel perdu : la revanche au prochain départ.')) + '</b></div>';
      }
      const board = driftBoard(g);
      if (board.length > 2) h += '<h3>' + T('LE TABLEAU (16)') + '</h3>' + board.map((r, i) => row((i + 1) + '. ' + escH(r.name) + (r.sim ? ' <small>' + T('(simulé)') + '</small>' : ''), r.n + '/100', r.me)).join('');
    } else if (isKart(g) && cup && g.mode === 'quick') {
      const rows = cupRows(), myRank = rows.findIndex((r) => r.me) + 1;
      h += '<h3>' + T('COUPE KART FUN · {a}/4', { a: cup.round }) + '</h3>' + rows.map((r, i) => row((i + 1) + '. ' + escH(r.name), r.p + ' ' + T('pts'), r.me)).join('');
      h += '<div class="note"><b>' + (cup.round < 4 ? T('Course suivante : {t}', { t: T(TRACKS[cup.tracks[cup.round]].name) }) : myRank === 1 ? T('Tu gagnes la coupe !') : T('Coupe terminée : tu finis {r}.', { r: ord(myRank) })) + '</b></div>';
    } else if (g.derby) {
      const md = madDog(g);
      h += '<h3>' + T('PRIX MAD DOG') + '</h3>' + (md ? row(escH(md.name) + (md === g.player ? ' — ' + T('c\'est toi !') : ''), T('{n} contacts', { n: md.f2hits || 0 }), md === g.player) : '')
        + row(T('Tes contacts'), String(g.player.f2hits || 0)) + (S.passive.size ? '<div class="note">' + T('{n} éliminé(s) pour passivité (30 s sans contact).', { n: S.passive.size }) + '</div>' : '');
    } else if (isMonster(g)) {
      const rows = g.cars.filter((c) => !c.absent && !c.gone).map((c) => ({ name: c.name, me: c === g.player, n: Math.round(c.f2score || 0) })).sort((a, b) => b.n - a.n);
      h += '<h3>' + T('FREESTYLE NOTÉ') + '</h3>' + rows.map((r, i) => row((i + 1) + '. ' + escH(r.name), r.n + ' ' + T('pts'), r.me)).join('')
        + '<div class="note"><b>' + (rows[0] && rows[0].me ? T('Champion freestyle : c\'est toi !') : T('Champion freestyle : {n}', { n: rows[0] ? escH(rows[0].name) : '' })) + '</b></div>';
    }
    const old = rg.querySelector('.f2res'); if (old) old.remove();
    if (h) { const div = document.createElement('div'); div.className = 'f2res'; div.innerHTML = h; rg.appendChild(div); }
    if (driftNext(g)) $('againTxt').textContent = series.runs.length < 2 ? T('RUN 2 : RÔLES INVERSÉS') : T('ONE MORE TIME !');
    else if (cupNextRace(g)) $('againTxt').textContent = T('COUPE : COURSE {a}/4', { a: cup.round + 1 });
  }
  function again(g) {          // bouton principal des résultats : enchaîner coupe / run suivant
    if (driftNext(g)) { seriesNext = true; $('results').classList.remove('on'); g.beginRace(); return true; }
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
  const pf = G.onPlayerFinish; G.onPlayerFinish = function () { if (S) driftFinish(this); return pf.apply(this, arguments); };
  const sq = G.settleQuick; G.settleQuick = function () { const had = !!this.report; sq.call(this); if (!had && S) settle(this); };
  const dr = G.drawResults; G.drawResults = function () { dr.call(this); results(this); };
  const oa = G.onAgain; G.onAgain = function () { if (S && again(this)) return; return oa.call(this); };
  const bt = G.boost; G.boost = function () { if (isKart(this) && this.player && this.player.f2item && this.race.state === 'green') { useItem(this, this.player); return; } return bt.call(this); };
  const gt = G.gapText; G.gapText = function (c) { if (this.derby && c.derbyWhy === 'passive') return T('PASSIF'); return gt.call(this, c); };
  const fg = G.funGo; G.funGo = function () {
    if (!cupNext || !cup) {          // nouveau départ depuis le menu : nouvelle coupe, 4 circuits à partir de celui choisi
      const all = DISC.kart.tracks.filter((t) => TRACKS[t]), cur = Save.quick.last.track, i = Math.max(0, all.indexOf(cur));
      cup = { round: 1, tracks: [0, 1, 2, 3].map((k) => all[(i + k) % all.length]), pts: new Map() };
    }
    cupNext = false; return fg.call(this);
  };
  const qg = G.quickGo; G.quickGo = function () {
    const q = Save.quick.last, k = typeof CAT !== 'undefined' ? CAT[q.cat] : null;
    if (this.qTab === 'race' && k && DISC[k.disc] && DISC[k.disc].scoring === 'drift' && !seriesNext) series = { runs: [], foeId: null };
    seriesNext = false; return qg.call(this);
  };
  return { get cup() { return cup; }, get series() { return series; }, noteOf, driftState: () => S && driftState(G.player) };
})();

Object.assign(I18N.en, {
  'Ta manche : {n} tours au volant, son résultat fait la grille de la suite': 'Your heat: {n} laps at the wheel, its result sets the grid for what follows',
  'Ta manche de survie au volant : les survivants partent devant en finale': 'Your survival heat at the wheel: survivors start at the front in the final',
  'La manche ne rapporte ni points ni argent : elle fait la grille de la suite du week-end.': 'The heat pays no points and no money: it sets the grid for the rest of the weekend.',
  'Note annulée : {r}': 'Score cancelled: {r}', 'tête-à-queue': 'spin', 'sortie de piste': 'off track', 'gros choc': 'big hit', 'sur le toit': 'on the roof',
  'La foule se lève : quel angle !': 'The crowd is on its feet: what an angle!',
  'NOTE {n}/100': 'SCORE {n}/100', 'annulée': 'cancelled', '{n} transitions': '{n} transitions',
  'Turbo': 'Boost', 'Bouclier': 'Shield', 'Projectile': 'Projectile', 'Banane': 'Banana',
  'Bouclier : objet bloqué !': 'Shield: item blocked!', 'Banane ! Tu pars en tête-à-queue': 'Banana! You spin out', 'Touché par un projectile !': 'Hit by a projectile!',
  'Bouclier actif': 'Shield up', 'Objet : {n} — touche X pour l\'utiliser': 'Item: {n} — press X to use it',
  'OBJET : {n} (X)': 'ITEM: {n} (X)', 'BOUCLIER {n} s': 'SHIELD {n}s', 'COUPE · course {a}/4': 'CUP · race {a}/4',
  'L\'arène se resserre : reste près de la piste !': 'The arena is shrinking: stay near the track!',
  'Éliminé : 30 s sans contact, les commissaires te sortent': 'Eliminated: 30s without contact, the officials pull you out',
  '{n} éliminé : trop passif': '{n} eliminated: too passive',
  'Agressivité : percute quelqu\'un dans {n} s !': 'Aggression: hit someone within {n}s!',
  'CONTACT DANS {n} s !': 'CONTACT IN {n}s!', 'Contacts : {n}': 'Contacts: {n}', 'Mad Dog : {n} ({k})': 'Mad Dog: {n} ({k})', 'arène resserrée': 'arena shrinking',
  'En l\'air ! Frein = backflip': 'Airborne! Brake = backflip',
  'Réception ratée : le flip n\'était pas fini !': 'Bad landing: the flip was not finished!',
  'BACKFLIP ! +{n}': 'BACKFLIP! +{n}', 'Saut +{n}': 'Jump +{n}', 'DONUT ! +60': 'DONUT! +60',
  'FREESTYLE {n} pts': 'FREESTYLE {n} pts', 'devant : {n} ({k})': 'leading: {n} ({k})', 'tu mènes': 'you lead',
  'Run {n} : rôles inversés, à toi de chasser': 'Run {n}: roles swapped, you chase now',
  'Duel en 2 runs : note /100, zéro sur spin ou sortie': 'Two-run duel: score /100, zero for a spin or going off',
  'Coupe kart fun : course {a}/4 — boîtes d\'objets en piste, touche X': 'Kart fun cup: race {a}/4 — item boxes on track, X to use',
  'Derby : 30 s sans contact = éliminé · prix Mad Dog au plus agressif': 'Derby: 30s without contact = eliminated · Mad Dog prize for the most aggressive',
  'Freestyle noté : tremplins, air time, backflip au frein, donuts': 'Scored freestyle: ramps, air time, brake backflip, donuts',
  'NOTE DE DRIFT': 'DRIFT SCORE', 'Ta note (ligne · angle · style)': 'Your score (line · angle · style)',
  'Run {n} contre {f}': 'Run {n} vs {f}', 'Total du duel': 'Duel total',
  'Run 2 : rôles inversés, le duel se joue là.': 'Run 2: roles swapped, the duel is decided there.',
  'ONE MORE TIME : totaux à 2 points près, un run de plus !': 'ONE MORE TIME: totals within 2 points, one more run!',
  'Tu gagnes le duel !': 'You win the duel!', 'Duel perdu : la revanche au prochain départ.': 'Duel lost: rematch next time.',
  'LE TABLEAU (16)': 'THE BRACKET (16)', '(simulé)': '(simulated)',
  'COUPE KART FUN · {a}/4': 'KART FUN CUP · {a}/4', 'Course suivante : {t}': 'Next race: {t}',
  'Tu gagnes la coupe !': 'You win the cup!', 'Coupe terminée : tu finis {r}.': 'Cup over: you finish {r}.',
  'PRIX MAD DOG': 'MAD DOG PRIZE', 'c\'est toi !': 'that\'s you!', '{n} contacts': '{n} contacts', 'Tes contacts': 'Your contacts',
  '{n} éliminé(s) pour passivité (30 s sans contact).': '{n} eliminated for passivity (30s without contact).',
  'FREESTYLE NOTÉ': 'SCORED FREESTYLE', 'Champion freestyle : c\'est toi !': 'Freestyle champion: that\'s you!',
  'Champion freestyle : {n}': 'Freestyle champion: {n}',
  'RUN 2 : RÔLES INVERSÉS': 'RUN 2: ROLES SWAPPED', 'ONE MORE TIME !': 'ONE MORE TIME!',
  'COUPE : COURSE {a}/4': 'CUP: RACE {a}/4', 'PASSIF': 'PASSIVE'
});

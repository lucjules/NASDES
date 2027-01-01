'use strict';
/* =====================================================================
   9zzzs. FUN PAR DISCIPLINE (volet C) : les formats réels, jouables
   - DRIFT : tandem de proximité réel, deux voitures simultanées : le lead ouvre
     la ligne, le chase le suit au plus près (distance, angle relatif et ligne
     mesurés en direct, 40 % de sa note) ; notation /100 ligne-angle-style
     (+ proximité pour le chase), zéro sur spin, sortie, contact du chase ou
     dépassement du lead ; duel en 2 runs rôles inversés (course rapide et
     carrière), One More Time si les totaux sont à 2 points près. Les autres
     duels du tableau de carrière se regardent en vrai (runs IA en piste,
     1 tour, touche X pour passer) ; en course rapide, les 14 autres notes
     du tableau restent simulées, annoncées comme telles.
   - KART FUN : boîtes d'objets (turbo, bouclier, projectile lent, banane),
     équilibrés par la place (le leader reçoit surtout de la défense), touche
     boost (X) pour utiliser, et coupe de 4 courses enchaînées aux points.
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
  const isDrift = (g) => !!(g.curDisc && g.curDisc.scoring === 'drift') && !g.netRun;
  const isKart = (g) => KartFun.active() && !g.netRun;
  const isMonster = (g) => !!(g.curDisc && g.curDisc.id === 'monster') && !g.special && !g.netRun && !(typeof Duo !== 'undefined' && Duo.on) && (g.mode === 'quick' || (g.mode === 'career' && g.wkRun && g.wkRun.k === 'freestyle'));
  const alive = (c) => !c.absent && !c.gone && !c.out && !c.derbyOut;
  const slide = (c) => { const v = Math.hypot(c.vx, c.vz); return { v, deg: v > 3 ? Math.abs(normAngle(Math.atan2(c.vx, c.vz) - c.th)) * 180 / Math.PI : 0, sgn: v > 3 ? Math.sign(normAngle(Math.atan2(c.vx, c.vz) - c.th)) : 0 }; };

  /* état de la course en cours (remis à zéro à chaque départ) */
  let S = null;
  const fresh = () => ({ drift: new Map(), notes: null, boxes: [], projs: [], bananas: [], group: null, cupCounted: false, driftCounted: false,
    aggWarn: 0, shrinkSaid: false, passive: new Set(), pairs: new Map(), ramps: [], trick: '', trickT: 0, hudK: '', roles: null, prox: null, proxCrowdT: 0, freeT: 0, freeDone: false });
  /* séries enchaînées (course rapide) */
  let cup = null, cupNext = false;          // coupe kart fun : { round, tracks, pts: Map id->{name,p} }
  let series = null, seriesNext = false;    // duel drift : { runs: [{me, foe, foeName}], foeId }
  let specNext = null;                      // duel spectateur à lancer : { a, z, leg, nameA, nameB, skillA, skillB } (a conduit la voiture du joueur, caméra derrière elle)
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

  /* ================= DRIFT : tandem de proximité, notation /100 ================= */
  /* rôles du run : run 1 tu mènes (lead), run 2 tu chasses (chase), One More Time tu remènes.
     En carrière, le numéro de run vient du tableau (Weekend.duel().leg) ; en course rapide, de la série. */
  function driftRoles(g) {
    const cars = g.cars.filter((c) => !c.absent && !c.gone);
    if (cars.length !== 2 || !cars.includes(g.player)) return null;
    if (S && S.spec) { const foe = cars.find((c) => c !== g.player), aLead = S.spec.leg % 2 === 0; return { leg: S.spec.leg, lead: aLead ? g.player : foe, chase: aLead ? foe : g.player, foe, spec: true }; }
    let leg = 0;
    if (g.mode === 'career' && g.wkRun && g.wkRun.k === 'duels' && typeof Weekend !== 'undefined' && Weekend.on(g.career)) leg = Weekend.duel(g.career).leg || 0;
    else if (series) leg = series.runs.length;
    const foe = cars.find((c) => c !== g.player), meLead = leg % 2 === 0;
    return { leg, lead: meLead ? g.player : foe, chase: meLead ? foe : g.player, foe };
  }
  function driftState(c) { let d = S.drift.get(c); if (!d) { d = { earn: 0, time: 0, zero: false, why: '', trans: 0, sign: 0, spinT: 0, offT: 0, crowdT: 0, crowdCd: 0, chase: false, proxEarn: 0, proxTime: 0, passT: 0 }; S.drift.set(c, d); } return d; }
  /* qualité de proximité du chase (0..1) : distance au lead (idéal 3 à 11 m), angle de glisse proche de celui du lead,
     même ligne (écart latéral) ; zéro si le chase est devant, trop loin, ou ne glisse pas pendant que le lead glisse */
  function proxQ(lead, chase) {
    const dist = Math.hypot(lead.x - chase.x, lead.z - chase.z), gapS = Track.wrapDelta(lead.pj.s, chase.pj.s);
    const ld = slide(lead), cd = slide(chase);
    if (gapS < -2 || gapS > 45 || ld.deg < 14 || ld.v < 10) return { q: 0, dist, gapS, judged: false, leadSlide: ld.deg >= 14 && ld.deg < 85 && ld.v >= 10 };
    const dq = dist < 3 ? 0.4 * dist / 3 : dist <= 11 ? 1 : clamp01(1 - (dist - 11) / 19);
    const aq = clamp01(1 - Math.abs(ld.deg - cd.deg) / 55) * clamp01((cd.deg - 8) / 14);
    const lq = clamp01(1 - Math.abs(lead.pj.lat - chase.pj.lat) / Math.max(2, Track.HW * 1.1));
    return { q: dq * (0.35 + 0.65 * aq) * (0.5 + 0.5 * lq), dist, gapS, judged: true, leadSlide: true };
  }
  const baseNote = (d) => (!d || d.time < 3 ? 0 : clamp(100 * d.earn / d.time * 1.55, 0, 100));
  const proxNote = (d) => (!d || d.proxTime < 3 ? 0 : clamp(100 * d.proxEarn / d.proxTime, 0, 100));
  const noteOf = (d) => (!d || d.zero || d.time < 3 ? 0 : clamp(Math.round(d.chase && d.proxTime >= 3 ? 0.6 * baseNote(d) + 0.4 * proxNote(d) : baseNote(d)), 0, 100));
  function driftTick(g, dt) {
    const R = g.race; if (R.state !== 'green') return;
    const roles = S.roles || (S.roles = driftRoles(g));
    let pq = null;
    if (roles) {
      pq = proxQ(roles.lead, roles.chase); S.prox = pq;
      const dc = driftState(roles.chase); dc.chase = true;
      if (pq.leadSlide && !dc.zero) { dc.proxTime += dt; if (pq.judged) dc.proxEarn += dt * pq.q; }          // loin ou devant pendant que le lead glisse : le temps compte, la proximité non
      /* contact du chase sur le lead, ou dépassement durable : zéro (règle du tandem) */
      const contact = pq.dist < 4.7 && Math.max(roles.chase.impact || 0, roles.lead.impact || 0) > 2.5 && slide(roles.chase).v > 8;
      dc.passT = pq.gapS < -5 && slide(roles.lead).v > 10 ? dc.passT + dt : 0;
      if (!dc.zero && (contact || dc.passT > 1)) {
        dc.zero = true; dc.why = contact ? 'contact' : 'pass';
        g.toast(roles.spec ? T(contact ? '{n} : note annulée, contact avec le lead' : '{n} : note annulée, il a dépassé le lead', { n: roles.chase === g.player ? S.spec.nameA : S.spec.nameB }) : roles.chase === g.player ? T(contact ? 'Note annulée : contact avec le lead' : 'Note annulée : tu as dépassé le lead') : T(contact ? '{n} te touche : sa note est annulée' : '{n} te dépasse : sa note est annulée', { n: roles.foe.name }), 3200);
      }
      /* la foule se lève sur une proximité tenue au plus près */
      S.proxCrowdT = pq.judged && pq.q > 0.72 ? S.proxCrowdT + dt : 0;
      if (S.proxCrowdT > 2) { S.proxCrowdT = -12; if (typeof Foule !== 'undefined' && Foule.evt) Foule.evt(g, g.player.pj.s, 0.95, 5); g.detail(T('La foule se lève : quelle proximité !'), 2000); }
    }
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
    if (roles && !p.finished && !p.out) {
      S.driftEndT = (roles.lead.finished || roles.chase.finished) ? (S.driftEndT || 0) + dt : 0;
      const cap = R.laps * Track.total / 10 + 90;
      if (S.driftEndT > (S.spec ? 8 : 25) || g.time - R.greenTime > cap) { p.finished = true; p.finishPos = 2; p.finishTime = g.time - R.greenTime; g.toast(T('Run terminé : les juges ont noté'), 3000); g.onPlayerFinish(); return; }
    }
    const role = roles ? (roles.lead === p ? 'LEAD' : 'CHASE') : '';
    const proxTxt = roles && pq ? ' · ' + T('proximité {d} m ({q} %)', { d: Math.round(pq.dist), q: Math.round(pq.q * 100) }) : '';
    if (roles && roles.spec) { const dB = driftState(roles.foe); setHud(T('SPECTATEUR') + ' · ' + S.spec.nameA + ' ' + noteOf(d) + ' – ' + noteOf(dB) + ' ' + S.spec.nameB + ' · ' + (roles.lead === p ? S.spec.nameA : S.spec.nameB) + ' LEAD' + proxTxt + ' · ' + T('X : passer ce run'), pq && pq.q > 0.72); return; }
    setHud((role ? role + ' · ' : '') + T('NOTE {n}/100', { n: noteOf(d) }) + ' · ' + Math.round(deg) + '°' + proxTxt + (d.zero ? ' · ' + T('annulée') : d.trans ? ' · ' + T(d.trans > 1 ? '{n} transitions' : '{n} transition', { n: d.trans }) : ''), deg > 45 || (pq && pq.q > 0.72));
  }
  /* IA tandem : le lead tient un rythme atteignable sur sa ligne ; le chase conduit avec la direction IA normale
     (braquer directement au cap le faisait partir en tête-à-queue), mais sur la ligne du lead, sans jamais le
     dépasser, à son allure plus une marge de rattrapage qui fond quand il se rapproche */
  function driftAIControl(car, dt, g) {
    const roles = S && S.roles; if (!roles || g.race.state !== 'green' || !car.ai || (car === g.player && !roles.spec) || (roles.lead && roles.lead.gone) || (roles.chase && roles.chase.gone)) return;          // tour simulé d'une voiture seule (Qualy.solo) : pas de tandem
    if (car === roles.lead) { car.capV = 24 + (car.ai.skill || 0.5) * 8; return; }
    if (car !== roles.chase) return;
    const lead = roles.lead, gap = Track.wrapDelta(lead.pj.s, car.pj.s), dist = Math.hypot(lead.x - car.x, lead.z - car.z), v = Math.hypot(car.vx, car.vz), lv = Math.hypot(lead.vx, lead.vz);
    car.ai.cool = Math.max(car.ai.cool || 0, 2); if (car.ai.mode === 'pass') { car.ai.mode = 'follow'; car.ai.passTarget = null; }          // jamais de dépassement
    car.ai.noLine = gap <= 16; car.ai.wob = 0; car.ai.baseLat = clamp(lead.pj.lat, -Track.HW + 1.5, Track.HW - 1.5);          // près : la ligne du lead ; lâché : la ligne de course pour revenir (hors ligne, il freinait là où le lead passait, écart mesuré 465 m)
    if (gap < -2) { car.thr = 0; car.brk = v > 6 ? 0.4 : 0; car.capV = Math.max(8, lv - 3); return; }          // devant le lead : on rend la place
    car.thr = Math.min(car.thr, gap > 10 ? 1 : gap > 7 ? 0.85 : gap > 4.5 ? 0.5 : 0.15);
    if ((dist < 5 && v > lv + 3) || gap < 2) car.brk = Math.max(car.brk, 0.55);
    if (v > lv + 5 && gap < 14) { car.thr = 0; car.brk = Math.max(car.brk, 0.45); }          // arrivée trop vite sur le lead : on lève avant le contact
    car.capV = gap < 70 ? Math.max(14, lv + clamp((gap - 7) * 0.9, 0, 24)) : 56;          // allure du lead + marge de rattrapage (v7 : 0,55/14 lâchait le chase dès que le lead était rapide, proximité 6-9/100 mesurée)
    car.ai.lapK = gap > 24 ? 1.22 : gap > 14 ? 1.16 : gap > 9 ? 1.10 : 1.04;          // rythme de virage du chase : en tandem réel, le chase tient l'allure du lead, il ne la subit pas
  }
  /* à l'arrivée : la note remplace les points bruts, le classement juge la note */
  function driftFinish(g) {
    if (!isDrift(g) || S.notes) return;
    S.notes = new Map();
    for (const c of g.cars) {
      if (c.absent || c.gone) continue;
      const d = driftState(c); if (c.out && !(S.spec && c === g.player)) { d.zero = true; d.why = d.why || 'out'; }          // spectateur : quitter le run ne punit pas le pilote regardé
      const n = noteOf(d); S.notes.set(c, n);
      if (c === g.player) DriftScore.pts = n;
      else { const full = g.race.laps * Track.total; c.driftPts = c.finished ? n : n / clamp(full / Math.max(Track.total * 0.5, c.dist || 0), 1, 3); }          // 15zd-modes prorate les points du rival pas encore arrivé : on divise d'avance pour que la note jugée reste la note affichée
    }
    const roles = S.roles;          // notes du run, lues par le règlement carrière (15zze-weekend.js)
    g._driftRun = roles ? { leg: roles.leg, spec: !!roles.spec, me: S.notes.get(g.player) || 0, foe: S.notes.get(roles.foe) || 0, meProx: Math.round(proxNote(driftState(g.player))), foeProx: Math.round(proxNote(driftState(roles.foe))), meLead: roles.lead === g.player } : null;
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
    if (green && !p.finished && !p.out) setHud(p.f2item ? T('OBJET : {n} ({k})', { n: T(ITEMS[p.f2item]).toUpperCase(), k: Input.state.touch ? T('touche ici') : Input.state.pad ? 'X' : Input.keyLabel('boost') }) : p.f2shieldT > 0 ? T('BOUCLIER {n} s', { n: Math.ceil(p.f2shieldT) }) : '', !!p.f2item);          // la course de la coupe est écrite en haut à droite, sous « KART FUN » (15-game.js)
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
    clearGroup(g); S = fresh(); S.spec = specNext; specNext = null; setHud('', false); g._freeRows = null; g._driftRun = null;
    for (const c of g.cars) {
      c.f2item = null; c.f2shieldT = 0; c.f2spinT = 0; c.f2pick = 0; c.f2agg = 0; c.f2hits = 0; c.f2score = 0; c.f2air = null; c.f2prevS = null; c.f2donutT = 0; c.f2donutCd = 0; c.f2shrink = false; c.f2combo = 1; c.f2comboT = 0; c.f2lastKind = ''; if (isDrift(g)) c.capV = null;
      if (c.f2shieldMesh) c.f2shieldMesh.visible = false;
    }
    if (isKart(g)) for (const c of g.cars) {
      if (!c.f2shieldMesh && c.group) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1.35, 14, 10), new THREE.MeshBasicMaterial({ color: 0x38d6ff, transparent: true, opacity: 0.28, depthWrite: false }));
        m.position.y = 0.7; m.visible = false; c.group.add(m); c.f2shieldMesh = m;
      }
    }
    buildBoxes(g);
    if (isDrift(g)) {          // tandem : le lead devant, le chase juste derrière sur la même ligne
      S.roles = driftRoles(g);
      if (S.roles) {
        g.race.laps = S.spec ? 1 : Math.min(g.race.laps, 2);          // spectateur : 1 tour par run, le tableau entier reste regardable          // un run de tandem, c'est 2 tours (pas les 11 tours d'une course rapide réglée longue)
        const s0 = Math.min(S.roles.lead.dist, S.roles.chase.dist), lat0 = clamp(S.roles.lead.pj.lat, -Track.HW + 2, Track.HW - 2);
        S.roles.lead.place(s0, lat0); S.roles.lead.dist = s0; S.roles.lead.prevS = S.roles.lead.pj.s; S.roles.lead.rank = S.roles.lead.gpos = 1;
        S.roles.chase.place(s0 - 9, lat0); S.roles.chase.dist = s0 - 9; S.roles.chase.prevS = S.roles.chase.pj.s; S.roles.chase.rank = S.roles.chase.gpos = 2;
        g.gridSlots = [{ c: S.roles.lead, s: s0, lat: lat0, k: 1 }, { c: S.roles.chase, s: s0 - 9, lat: lat0, k: 2 }]; g.startRank = g.player.rank;
        driftState(S.roles.chase).chase = true;
        if (S.spec) { const p = g.player; AI.make(p, g.rng, p.pj.lat, false); p.ai.skill = clamp(S.spec.skillA, 0.05, 0.98); p.ctrl = (c, dt) => AI.control(c, dt, g); if (S.roles.foe.ai) S.roles.foe.ai.skill = clamp(S.spec.skillB, 0.05, 0.98);
          g.toast('Spectateur : {a} contre {b}, run {n} ({l} mène) — touche X pour passer', 4200, { a: S.spec.nameA, b: S.spec.nameB, n: S.spec.leg + 1, l: S.roles.lead === p ? S.spec.nameA : S.spec.nameB }); }
        else g.toast(S.roles.leg >= 2 ? 'ONE MORE TIME : tu mènes, {f} te chasse au plus près' : S.roles.lead === g.player ? 'Run {n} : tu es le LEAD, ouvre la ligne, {f} te chasse' : 'Run {n} : tu es le CHASE, colle au pare-chocs de {f} sans le toucher', 4200, { n: S.roles.leg + 1, f: S.roles.foe.name });          // traduit par toast()
      }
    }
    if (isDrift(g) && g.mode === 'quick' && !g.special && !S.roles) g.toast(T('Duel en 2 runs : note /100, zéro sur spin ou sortie'), 3600);
    if (isKart(g) && cup && g.mode === 'quick') g.toast(T('Coupe kart fun : course {a}/4 — boîtes d\'objets en piste, touche X', { a: cup.round }), 3600);
    if (g.derby) g.toast(T('Derby : 30 s sans contact = éliminé · prix Mad Dog au plus agressif'), 3800);
    if (isMonster(g)) { S.freeScale = clamp(Track.total / 1000, 0.3, 1); g.race.laps = Math.max(g.race.laps, Math.ceil(3400 / Math.max(200, Track.total))); g.toast(T('Freestyle noté, 100 s : tremplins, backflip au frein, donuts, combos'), 4200); }          // assez de tours pour tenir les 100 s : le chrono décide, pas la ligne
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
    if (isDrift(g) && series && !S.driftCounted && S.notes && !S.spec) {
      S.driftCounted = true;
      const foe = g.cars.find((c) => c !== g.player && !c.absent && !c.gone);
      series.runs.push({ me: S.notes.get(g.player) || 0, foe: foe ? S.notes.get(foe) || 0 : 0, foeName: foe ? foe.name : '' });
      if (foe) series.foeId = foe.id;
    }
  }
  const cupRows = () => [...cup.pts.values()].sort((a, b) => b.p - a.p);
  const seriesTotals = () => series ? series.runs.reduce((o, r) => ({ me: o.me + r.me, foe: o.foe + r.foe }), { me: 0, foe: 0 }) : { me: 0, foe: 0 };
  const driftNext = (g) => isDrift(g) && g.mode === 'quick' && !g.special && series && (series.runs.length < 2 || (series.runs.length === 2 && Math.abs(seriesTotals().me - seriesTotals().foe) <= 2));
  /* le duel n'est pas fini après ce run (le run en cours compte, même avant son règlement) */
  function encore(g) {
    if (!S || !S.notes || S.spec || !isDrift(g) || g.mode !== 'quick' || g.special || !series) return false; if (S.driftCounted) return !!driftNext(g);
    const foe = g.cars.find((c) => c !== g.player && !c.absent && !c.gone), t = seriesTotals(), n = series.runs.length + 1; return n < 2 || (n === 2 && Math.abs(t.me + (S.notes.get(g.player) || 0) - t.foe - (foe ? S.notes.get(foe) || 0 : 0)) <= 2);
  }
  const cupNextRace = (g) => isKart(g) && cup && g.mode === 'quick' && cup.round < 4;

  /* ================= résultats ================= */
  function results(g) {
    const rg = $('resGains'); if (!rg || !S) return;
    let h = '';
    const row = (a, b, me) => '<div class="g' + (me ? ' tot' : '') + '"><span>' + a + '</span><em>' + b + '</em></div>';
    if (isDrift(g) && S.notes && S.spec) {
      h += '<h3>' + T('DUEL SPECTATEUR') + '</h3>' + row(escH(S.spec.nameA), (S.notes.get(g.player) || 0) + '/100') + row(escH(S.spec.nameB), (S.roles ? S.notes.get(S.roles.foe) || 0 : 0) + '/100')
        + '<div class="note">' + T('Notes mesurées en piste, pas simulées.') + '</div>';
    } else if (isDrift(g) && S.notes) {
      const me = S.notes.get(g.player) || 0, d = driftState(g.player);
      h += '<h3>' + T('NOTE DE DRIFT') + '</h3>' + row(T(S.roles && S.roles.lead === g.player ? 'Ta note de LEAD (ligne · angle · style)' : 'Ta note de CHASE (ligne · angle · style · proximité)'), me + '/100' + (d.zero ? ' · ' + T('annulée') : ''), true)
        + row(T('Ligne · angle · style'), Math.round(baseNote(d)) + '/100') + (d.chase ? row(T('Proximité (distance · angle relatif · ligne)'), Math.round(proxNote(d)) + '/100') : '');
      if (series && series.runs.length) {
        const t = seriesTotals(), n = series.runs.length; if (g.mode === 'quick' && !g.special) $('resTitle').textContent = driftNext(g) ? T('RUN {n} TERMINÉ', { n }) : T(t.me > t.foe ? 'DUEL GAGNÉ !' : 'DUEL PERDU');          // un run n'est pas une victoire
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
      const rows = g.cars.filter((c) => !c.absent && !c.gone).map((c) => ({ name: c.name, me: c === g.player, n: Math.round(c.f2score || 0), note: freeNote(c.f2score) })).sort((a, b) => b.n - a.n);
      h += '<h3>' + T('FREESTYLE NOTÉ') + '</h3>' + rows.map((r, i) => row((i + 1) + '. ' + escH(r.name), r.n + ' ' + T('pts') + ' · ' + dec(r.note, 1) + '/10', r.me)).join('')
        + '<div class="note"><b>' + (rows[0] && rows[0].me ? T('Champion freestyle : c\'est toi !') : T('Champion freestyle : {n}', { n: rows[0] ? escH(rows[0].name) : '' })) + '</b></div>';
    }
    const old = rg.querySelector('.f2res'); if (old) old.remove();
    if (h) { const div = document.createElement('div'); div.className = 'f2res'; div.innerHTML = h; rg.appendChild(div); }
    if (driftNext(g)) $('againTxt').textContent = series.runs.length < 2 ? T('RUN 2 : RÔLES INVERSÉS') : T('ONE MORE TIME !');
    else if (cupNextRace(g)) $('againTxt').textContent = T('COUPE : COURSE {a}/4', { a: cup.round + 1 });
  }
  function again(g) {          // bouton principal des résultats : enchaîner coupe / run suivant
    if (driftNext(g)) { seriesNext = true; $('results').classList.remove('on'); g.beginRace(); return true; }
    if (isDrift(g) && g.mode === 'quick' && series && series.runs.length >= 2) series = { runs: [], foeId: null };          // duel terminé : le prochain départ repart à zéro (avant : les runs s'accumulaient)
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
  const pf = G.onPlayerFinish; G.onPlayerFinish = function () { if (S) { driftFinish(this); monsterFinish(this); } return pf.apply(this, arguments); };
  const po = G.onPlayerOut; G.onPlayerOut = function () { if (S) { driftFinish(this); monsterFinish(this); } return po.apply(this, arguments); };          // abandon : la note du run (zéro si tu abandonnes) et le score freestyle sont figés avant le règlement
  const ac = AI.control; AI.control = function (car, dt, g) { ac(car, dt, g); if (S && isDrift(g)) driftAIControl(car, dt, g); };
  const sq = G.settleQuick; G.settleQuick = function () { if (S) monsterFinish(this); const had = !!this.report; sq.call(this); if (!had && S) settle(this); };
  const dr = G.drawResults; G.drawResults = function () { dr.call(this); results(this); };
  const oa = G.onAgain; G.onAgain = function () { if (S && again(this)) return; return oa.call(this); };
  const bt = G.boost; G.boost = function () { if (S && S.spec && this.race.state === 'green' && !this.player.finished) { this.player.finished = true; this.player.finishPos = 2; this.player.finishTime = this.time - this.race.greenTime; this.toast(T('Run passé : les juges notent ce qui a été roulé'), 2600); this.onPlayerFinish(); return; } if (isKart(this) && this.player && this.player.f2item && this.race.state === 'green') { useItem(this, this.player); return; } return bt.call(this); };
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
  return { get cup() { return cup; }, get series() { return series; }, encore, noteOf, proxQ, freeNote, noteCar: (c) => (S && c ? noteOf(driftState(c)) : 0), driftState: () => S && driftState(G.player), state: () => S, finish: (g) => { if (S) driftFinish(g); return g._driftRun; }, spectate: (x) => { specNext = x; }, specFoe: () => (specNext ? specNext.z : null), get spec() { return S && S.spec; } };
})();

Object.assign(I18N.en, {
  'Ta manche : {n} tours au volant, son résultat fait la grille de la suite': 'Your heat: {n} laps at the wheel, its result sets the grid for what follows',
  'Ta manche de survie au volant : les survivants partent devant en finale': 'Your survival heat at the wheel: survivors start at the front in the final',
  'La manche ne rapporte ni points ni argent : elle fait la grille de la suite du week-end.': 'The heat pays no points and no money: it sets the grid for the rest of the weekend.',
  'Note annulée : {r}': 'Score cancelled: {r}', 'tête-à-queue': 'spin', 'sortie de piste': 'off track', 'gros choc': 'big hit', 'sur le toit': 'on the roof',
  'La foule se lève : quel angle !': 'The crowd is on its feet: what an angle!',
  'NOTE {n}/100': 'SCORE {n}/100', 'annulée': 'cancelled', '{n} transition': '{n} transition', 'RUN {n} TERMINÉ': 'RUN {n} DONE', 'DUEL GAGNÉ !': 'BATTLE WON!', '{n} transitions': '{n} transitions',
  'Turbo': 'Turbo', 'Bouclier': 'Shield', 'Projectile': 'Projectile', 'Banane': 'Banana',
  'Bouclier : objet bloqué !': 'Shield: item blocked!', 'Banane ! Tu pars en tête-à-queue': 'Banana! You spin out', 'Touché par un projectile !': 'Hit by a projectile!',
  'Bouclier actif': 'Shield up', 'Objet : {n} — touche X pour l\'utiliser': 'Item: {n} — press X to use it',
  'OBJET : {n} ({k})': 'ITEM: {n} ({k})', 'touche ici': 'tap here', 'BOUCLIER {n} s': 'SHIELD {n}s', 'KART FUN · COURSE {a}/4': 'KART FUN · RACE {a}/4', 'COUPE · course {a}/4': 'CUP · race {a}/4',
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
  'COUPE : COURSE {a}/4': 'CUP: RACE {a}/4', 'PASSIF': 'PASSIVE',
  'proximité {d} m ({q} %)': 'proximity {d} m ({q}%)',
  'Note annulée : contact avec le lead': 'Score cancelled: contact with the lead',
  'Note annulée : tu as dépassé le lead': 'Score cancelled: you passed the lead',
  '{n} te touche : sa note est annulée': '{n} touches you: their score is cancelled',
  '{n} te dépasse : sa note est annulée': '{n} passes you: their score is cancelled',
  'La foule se lève : quelle proximité !': 'The crowd is on its feet: what proximity!',
  'ONE MORE TIME : tu mènes, {f} te chasse au plus près': 'ONE MORE TIME: you lead, {f} chases you close',
  'Run {n} : tu es le LEAD, ouvre la ligne, {f} te chasse': 'Run {n}: you are the LEAD, open the line, {f} chases you',
  'Run {n} : tu es le CHASE, colle au pare-chocs de {f} sans le toucher': 'Run {n}: you are the CHASE, stick to {f} bumper without touching',
  'Ta note de LEAD (ligne · angle · style)': 'Your LEAD score (line · angle · style)',
  'Ta note de CHASE (ligne · angle · style · proximité)': 'Your CHASE score (line · angle · style · proximity)',
  'Ligne · angle · style': 'Line · angle · style',
  'Proximité (distance · angle relatif · ligne)': 'Proximity (distance · relative angle · line)',
  'Freestyle noté, 100 s : tremplins, backflip au frein, donuts, combos': 'Scored freestyle, 100s: ramps, brake backflip, donuts, combos',
  'Freestyle terminé : les juges ont noté !': 'Freestyle over: the judges have scored!',
  '{n} rentre un backflip !': '{n} lands a backflip!',
  'BACKFLIP !': 'BACKFLIP!', 'Saut': 'Jump', 'DONUT !': 'DONUT!',
  'Run terminé : les juges ont noté': 'Run over: the judges have scored',
  '{n} : note annulée, contact avec le lead': '{n}: score cancelled, contact with the lead',
  '{n} : note annulée, il a dépassé le lead': '{n}: score cancelled, passed the lead',
  'SPECTATEUR': 'SPECTATING', 'X : passer ce run': 'X: skip this run',
  'Spectateur : {a} contre {b}, run {n} ({l} mène) — touche X pour passer': 'Spectating: {a} vs {b}, run {n} ({l} leads) — X to skip',
  'DUEL SPECTATEUR': 'SPECTATED DUEL', 'Notes mesurées en piste, pas simulées.': 'Scores measured on track, not simulated.',
  'Run passé : les juges notent ce qui a été roulé': 'Run skipped: judges score what was driven'
});

/* surprise v7-E : le klaxon (touche H, remappable). Deux notes, et l'IA juste devant
   se décale un peu pour laisser passer — hors ligne seulement, aucun effet en ligne
   (rien n'est synchronisé) ni sur les performances. */
(() => {
  let cool = 0;
  if (typeof Input !== 'undefined') Input.on('horn', () => {
    const g = Game, p = g.player, now = performance.now();
    if (!p || g.race.state !== 'green' || g.paused || now < cool) return;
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

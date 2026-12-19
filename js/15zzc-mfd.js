'use strict';
/* =====================================================================
   Refonte R2 · Écran multifonction (MFD), ouvert en course sans lâcher le volant
   - clavier : U ouvre / ferme ; I et K choisissent la ligne ; J et L règlent ; O change de page (1 à 4 : page directe) ;
   - manette : L3 appuyé brièvement ouvre / ferme (L3 maintenu : classement plein écran, 15zzb) ; la croix choisit (↑ ↓) et règle (← →),
     LB / RB changent de page : tant que l'écran est ouvert, ces boutons ne dirigent plus la voiture ni ne passent les rapports ;
   - souris / doigt : onglets, flèches ‹ ›.
   Trois pages :
   1. Stratégie et arrêts : plans A / B / C de l'ingénieur (nombre d'arrêts, tours, gommes, carburant), plan du prochain arrêt
      (le même que celui du menu pause : G.plan / G.planAct, 15zj-strategie.js), fenêtre d'arrêt, durée et place estimée à la sortie ;
   2. Moteur et énergie : mode moteur, mélange, déploiement hybride (Grand Prix, Hypercars), mode attaque (Formule électrique), aileron mobile ;
   3. État de la voiture : 4 pneus (usure, température de surface et de cœur, pression), dégâts par zone, moteur, répartition de freinage ;
   4. Radio (R3, 15zzd-radio.js) : questions à l'ingénieur, écart à chaque tour, niveau de bavardage.
   Les effets sont dans la physique (05-car.js : PU ; 05b-mech.js : chauffe ; 15-game.js : consommation ; 15p-cats2.js : hybride ;
   15n-race.js : aileron mobile par zones) et s'appliquent aussi aux adversaires.
   ===================================================================== */
const MFD = (() => {
  const PAGES = ['STRATÉGIE', 'MOTEUR', 'VOITURE', 'RADIO'];
  const PAD_CAP = new Set([4, 5, 12, 13, 14, 15]);
  let open = false, page = 0, sel = [0, 0, 0, 0], drawT = 9, prevPad = {};
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const sg = (d) => (d > 0 ? '+' + d : d < 0 ? '−' + (-d) : '0');
  const pct = (x) => Math.round(clamp(x, 0, 1) * 100) + ' %';
  const lapOf = (x) => (x && isFinite(x.lastLap) && x.lastLap > 0 && x.lastLap < 1e6 ? x.lastLap : 0);
  const inRace = (G) => { const R = G.race; return !!(G.player && R && R.state !== 'menu' && R.state !== 'qualy' && !G.paused && !(G.overlayOpen && G.overlayOpen())); };
  const compName = (k) => T((COMP[k] || COMP[1]).name);
  const compTag = (k) => '<i class="mc" style="background:' + (COMP[k] || COMP[1]).col + '"></i>' + compName(k);

  /* ---------- stratégie : plans de l'ingénieur ---------- */
  function plans(G, c) {
    const R = G.race, D = G.curDisc || {}, left = Strat.left(G, c), wet = Weather.wet > 0.3 || Weather.rain > 0.1;
    if (R.laps < 3 || left < 1.5 || !Strat.stops) return [];
    const st = Strat.stops(G, c, left), nMin = st.later, lapT = lapRef(Track.def, D), now = c.lapNo;
    const need2 = !!D.twoComp && !wet && !!c.compsUsed && c.compsUsed.size < 2 && R.laps >= 6;
    const refuel = Phys.fuel && !RaceK.noRefuel && RaceK.fuel > 0, out = [], seen = new Set();
    for (let n of [nMin, nMin + 1, nMin + 2]) {
      if (need2 && n === 0) n = 1;
      if (n > 5 || seen.has(n)) continue; seen.add(n);
      if (n === 0) { out.push({ n: 0, laps: [], comps: [], litres: [] }); continue; }
      let first = left / (n + 1); if (st.reach < 99) first = Math.min(first, Math.max(1, st.reach - 0.5));
      const rem = left - first, laps = [], comps = [], litres = [];
      for (let k = 0; k < n; k++) laps.push(clamp(Math.round(now + first + rem * k / n), now, R.laps - 1));
      for (let k = 0; k < n; k++) {
        const stint = rem / n, ck = wet ? 3 : Strat.pick(c, stint * lapT);
        comps.push(ck == null ? 3 : ck);
        if (refuel) litres.push(Math.round(Math.min(FUEL.tank, Strat.fuelNeed(G, c, (n - k) * stint) - (k === 0 ? Math.max(0, c.fuel - first * Strat.lapFuel(G, c)) : 0))));
      }
      if (need2 && comps.every((k) => c.compsUsed.has(k))) comps[comps.length - 1] = c.comp === 1 ? 2 : 1;          // règle des deux gommes
      out.push({ n, laps, comps, litres });
    }
    return out.slice(0, 3);
  }
  function planText(p) {
    if (!p.n) return T('Sans arrêt');
    return T(p.n > 1 ? '{n} arrêts' : '{n} arrêt', { n: p.n }) + ' · ' + p.laps.map((l, i) => T('T{l}', { l }) + ' ' + (COMP[p.comps[i]] || COMP[1]).letter).join(', ');
  }
  function applyPlan(G, i) {
    const c = G.player, L = plans(G, c), p = L[i]; if (!p) return;
    G.stratPlan = { i, n: p.n, laps: p.laps.slice(), comps: p.comps.slice(), litres: p.litres.slice(), stops: c.pitStops };
    if (p.n) { G.plan.tyres = 4; G.plan.comp = p.comps[0]; if (p.litres.length && Phys.fuel && !RaceK.noRefuel) { G.plan.fuel = 2; G.plan.litres = clamp(p.litres[0], 5, FUEL.tank); } }
    if (G.toast) G.toast(T('Plan {p} : {t}', { p: 'ABC'[i], t: planText(p) }), 2400);
  }
  /* après un arrêt : le plan suivi passe au relais suivant */
  function follow(G) {
    const c = G.player, P = G.stratPlan; if (!P) return;
    if (P.stops == null) P.stops = c.pitStops;          // R3 : le compteur d'arrêts est porté par le plan (un plan posé d'ailleurs n'est pas décalé à tort)
    if (c.pitStops === P.stops) return;
    P.stops = c.pitStops; P.laps.shift(); P.comps.shift(); (P.litres || []).shift(); P.n = P.laps.length;
    if (P.n) { G.plan.tyres = 4; G.plan.comp = P.comps[0]; if (P.litres.length && Phys.fuel && !RaceK.noRefuel) { G.plan.fuel = 2; G.plan.litres = clamp(P.litres[0], 5, FUEL.tank); } }
  }
  /* temps perdu par un arrêt maintenant, et place estimée à la sortie */
  function exitEst(G, c) {
    const D = G.curDisc, v = Track.total / (lapOf(c) || lapRef(Track.def, D)), len = Math.max(120, CFG.pit.exitS - CFG.pit.entryS);
    const lane = Math.max(0, len / CFG.pit.limit - len / v) + 3, svc = G.planTime ? G.planTime(c, G.fuelAdd(c)) : CFG.pit.base, loss = lane + svc;
    let pos = c.rank;
    for (const o of G.order) { if (o === c || o.gone || o.out || o.finished) continue; const d = c.dist - o.dist; if (d > 0 && d / v < loss) pos++; }
    return { loss, svc, pos };
  }

  /* ---------- lignes réglables ---------- */
  const opt = (label, names, cur, set, hint) => ({ label, val: T(names[cur]), dec: () => set(Math.max(0, cur - 1)), inc: () => set(Math.min(names.length - 1, cur + 1)), hint });
  function rowsOf(G, pg) {
    const c = G.player, D = G.curDisc || {}, pl = G.plan, rows = [];
    const act = (a) => () => { G.planAct(a); };
    if (pg === 0) {
      const L = plans(G, c), P = G.stratPlan;
      if (L.length) rows.push({ label: T('Plan de l\'ingénieur'), val: P ? 'ABC'[P.i] : '—', dec: () => applyPlan(G, Math.max(0, (P ? P.i : 1) - 1)), inc: () => applyPlan(G, Math.min(L.length - 1, P ? P.i + 1 : 0)), hint: T('A : le moins d\'arrêts ; B et C : un arrêt de plus, gommes plus tendres') });
      rows.push({ label: T('Arrêt ce tour'), val: T(G.pitReq ? 'DEMANDÉ' : 'NON'), dec: () => { if (G.pitReq) G.togglePit(); }, inc: () => { if (!G.pitReq) G.togglePit(); } });
      if (pl.tyres == null) Object.assign(pl, { tyres: 4, rep: 0, litres: Math.round(FUEL.tank / 2) });
      const TY = [4, 2, 0]; rows.push(opt(T('Pneus'), ['4 neufs', '2 neufs', 'Aucun'], Math.max(0, TY.indexOf(pl.tyres)), (i) => G.planAct('tyres:' + TY[i])));
      if (pl.tyres === 4) rows.push({ label: T('Gomme'), val: compTag(pl.comp), dec: act('comp:' + Math.max(0, pl.comp - 1)), inc: act('comp:' + Math.min(COMP.length - 1, pl.comp + 1)) });
      if (Phys.fuel && !RaceK.noRefuel && RaceK.fuel > 0) {
        rows.push(opt(T('Carburant'), ['Auto', 'Plein', 'Au litre'], pl.fuel | 0, (i) => G.planAct('fuel:' + i)));
        if (pl.fuel === 2) rows.push({ label: T('Litres à ajouter'), val: T('+{n} L', { n: Strat.litres(G) }), dec: act('lit:-5'), inc: act('lit:5') });
      }
      rows.push(opt(T('Réparations'), ['Complètes', 'Rapides', 'Aucune'], pl.rep | 0, (i) => G.planAct('rep:' + i)));
      if (c.S) {
        rows.push({ label: T('Appui (à l\'arrêt)'), val: sg(pl.df | 0), dec: act('df:' + Math.max(-2, (pl.df | 0) - 1)), inc: act('df:' + Math.min(2, (pl.df | 0) + 1)) });
        rows.push({ label: T('Pression (à l\'arrêt)'), val: sg(pl.press | 0), dec: act('press:' + Math.max(-2, (pl.press | 0) - 1)), inc: act('press:' + Math.min(2, (pl.press | 0) + 1)) });
      }
    } else if (pg === 1) {
      if (!D.energy) rows.push(opt(T('Mode moteur'), ['Préservation', 'Normal', 'Puissance'], c.eng == null ? 1 : c.eng, (i) => { c.eng = i; }, T('Puissance : plus vite, mais le moteur chauffe et casse plus facilement')));
      if (!D.energy && Phys.fuel && RaceK.fuel > 0) rows.push(opt(T('Mélange carburant'), ['Pauvre', 'Standard', 'Riche'], c.mix == null ? 1 : c.mix, (i) => { c.mix = i; }, T('Pauvre : 15 % de carburant en moins, un peu moins de puissance')));
      if (c.ers != null) rows.push(opt(T('Déploiement hybride'), ['Récupération', 'Équilibré', 'Dépassement'], c.ersMode == null ? 1 : c.ersMode, (i) => { c.ersMode = i; }, T('Dépassement : plus de poussée, la batterie se vide vite')));
      if (D.energy) rows.push({ label: T('Mode attaque'), val: c.attackT > 0 ? T('ACTIF {s} s', { s: Math.ceil(c.attackT) }) : T('{n} restant(s)', { n: c.attacks | 0 }), dec: () => {}, inc: () => G.attack(), hint: T('→ : déclencher (45 s de puissance en plus)') });
    } else if (pg === 3) {
      return Radio.rows(G);
    } else if (pg === 2) {
      if (c.S) rows.push({ label: T('Répartition de freinage'), val: sg(c.S.bias | 0) + ' ' + T(c.S.bias > 0 ? '(arrière)' : c.S.bias < 0 ? '(avant)' : '(base)'), dec: () => { c.S.bias = clamp((c.S.bias | 0) - 1, -5, 5); }, inc: () => { c.S.bias = clamp((c.S.bias | 0) + 1, -5, 5); }, hint: T('Vers l\'arrière : plus de freinage, voiture plus instable') });
    }
    return rows;
  }

  /* ---------- informations ---------- */
  function infoOf(G, pg) {
    const c = G.player, D = G.curDisc || {}, R = G.race; let h = '';
    const line = (a, b, cls) => '<div class="mi' + (cls ? ' ' + cls : '') + '"><span>' + a + '</span><b>' + b + '</b></div>';
    if (pg === 0) {
      const L = plans(G, c), P = G.stratPlan;
      if (L.length) h += '<div class="ms">' + T('PLANS DE L\'INGÉNIEUR') + '</div>' + L.map((p, i) => line('<i class="mp' + (P && P.i === i ? ' on' : '') + '">' + 'ABC'[i] + '</i>', planText(p), P && P.i === i ? 'on' : '')).join('');
      else h += '<div class="ms">' + T('Course trop courte pour un plan d\'arrêts') + '</div>';
      const nx = P && P.laps.length ? P.laps[0] : null;
      if (nx != null) h += line(T('Fenêtre d\'arrêt'), T('tours {a} à {b}', { a: Math.max(c.lapNo, nx - 2), b: Math.min(R.laps - 1, nx + 2) }));
      if (!c.pit) { const e = exitEst(G, c); h += line(T('Arrêt maintenant'), T('{s} s perdues · ressortie P{p}', { s: e.loss.toFixed(1), p: e.pos })); }
      if (RaceK.mstop && !c.svcStops) h += line(T('Règle'), T('arrêt obligatoire à faire'), 'warn');
      if (D.twoComp && c.compsUsed && c.compsUsed.size < 2 && Weather.wet < 0.3) h += line(T('Règle'), T('deuxième gomme à monter'), 'warn');
    } else if (pg === 1) {
      if (c.ers != null) h += line(T('Batterie hybride'), '<u class="mg"><i style="width:' + Math.round(c.ers) + '%"></i></u> ' + Math.round(c.ers) + ' %', c.ers < 10 ? 'warn' : '');
      if (D.energy && c.energy != null) h += line(T('Batterie'), '<u class="mg"><i style="width:' + Math.round(c.energy) + '%"></i></u> ' + Math.round(c.energy) + ' %', c.energy < 10 ? 'warn' : '');
      if (Phys.fuel && RaceK.fuel > 0 && !D.energy) {
        const per = Strat.lapFuel(G, c), left = Strat.left(G, c), can = per > 0 ? c.fuel / per : 99, m = can - left;
        h += line(T('Carburant'), T('{f} L · {n} tours', { f: Math.round(c.fuel), n: can.toFixed(1) }));
        h += line(T('Marge à l\'arrivée'), (m >= 0 ? '+' : '') + m.toFixed(1) + ' ' + T('tour(s)'), m < 0 ? 'warn' : '');
      }
      if (D.drs) {
        const z = Drs.zones(), st = c.drs ? T('OUVERT') : c.drsOk ? T('disponible dans la zone') : c.lapNo < 3 ? T('à partir du tour 3') : isFinite(c.drsGap) ? T('écart à la détection {g} s', { g: c.drsGap.toFixed(2) }) : '—';
        h += line(T('Aileron mobile'), st, c.drs ? 'ok' : ''); h += line(T('Zones'), String(z.length));
      }
      if (Phys.sim) h += line(T('Température moteur'), Math.round(c.heat || 88) + ' °C', (c.heat || 0) > 118 ? 'warn' : '');
    } else if (pg === 3) {
      h += Radio.info(G);
    } else {
      const ty = typeof HudX !== 'undefined' && HudX.tyres ? HudX.tyres(c) : [];
      h += '<div class="ms">' + T('PNEUS (USURE)') + ' · ' + compName(c.comp) + ' · ' + T('{n} tours', { n: Math.max(0, (c.lapNo || 1) - Math.max(1, c.lastPitLap)) }) + (c.S ? ' · ' + T('pression {p}', { p: sg(c.S.press | 0) }) : '') + '</div><div class="mt">';
      for (const [n, w, temp] of ty) h += '<div class="' + (w > 0.75 ? 'warn' : '') + '"><small>' + T(n) + '</small><b>' + pct(w) + '</b><em>' + (Phys.temp ? Math.round(temp) + '°' : '') + '</em></div>';
      h += '</div>' + (Phys.temp ? line(T('Cœur des pneus'), Math.round(c.tt || 0) + ' °C · ' + T('idéal {t} °C', { t: (COMP[c.comp] || COMP[1]).topt })) : '');
      const z = c.dz || {}, lost = c.lost || 0, dm = (v) => Math.round(v || 0) + ' %';
      h += '<div class="ms">' + T('DÉGÂTS') + ' · ' + dm(c.dmg) + '</div>';
      /* pièce par pièce (05o-pieces.js) : l'avant, l'arrière et le moteur toujours, les autres dès qu'elles sont touchées */
      const Q = c.pz || Pieces.ZERO;
      for (const k of PIECES) {
        const v = Q[k], gone = (k === 'fw' && lost & (1 << PART.splitter)) || (k === 'rw' && lost & (1 << PART.wing));
        if (v < 5 && !gone && k !== 'fw' && k !== 'rw' && k !== 'eng') continue;
        h += line(T(pieceName(c, k)), gone ? T('perdu') : dm(v), v > 25 || gone ? 'warn' : '');
      }
      void z;
      h += line(T('Suspension, alignement'), Math.abs(c.pull || 0) < 0.02 ? T('alignée') : T(c.pull > 0 ? 'tire à gauche' : 'tire à droite'), Math.abs(c.pull || 0) >= 0.02 ? 'warn' : '');
      if (c.flat) h += line(T('Crevaison'), T('OUI'), 'warn');
      if (Phys.sim) h += line(T('Moteur'), Math.round(c.heat || 88) + ' °C' + ((c.grille || 0) > 0.05 ? ' · ' + T('calandre {p}', { p: pct(c.grille) }) : ''), (c.heat || 0) > 118 ? 'warn' : '');
    }
    return h;
  }

  /* ---------- affichage ---------- */
  function draw(G) {
    const el = $('mfd'); if (!el) return;
    const rows = rowsOf(G, page); sel[page] = clamp(sel[page], 0, Math.max(0, rows.length - 1));
    let h = '<div class="mh">' + PAGES.map((p, i) => '<span class="tab' + (i === page ? ' on' : '') + '" data-mf="p:' + i + '">' + (i + 1) + ' · ' + T(p) + '</span>').join('') + '</div><div class="mb">';
    rows.forEach((r, i) => { h += '<div class="mr' + (i === sel[page] ? ' sel' : '') + '" data-mf="r:' + i + '"><span>' + esc(r.label) + '</span><b data-mf="d:' + i + '">‹</b><em>' + r.val + '</em><b data-mf="i:' + i + '">›</b></div>'; });
    const hr = rows[sel[page]]; if (hr && hr.hint) h += '<div class="mhint">' + esc(hr.hint) + '</div>';
    h += infoOf(G, page) + '</div><div class="mf">' + T(Input.state && Input.state.pad ? 'Croix ↑↓ choisir · ←→ régler · LB RB page · L3 fermer' : 'I K choisir · J L régler · O page · U fermer') + '</div>';
    if (el._h !== h) { el._h = h; el.innerHTML = h; }
  }
  function setOpen(G, v) {
    open = !!v && inRace(G); const el = $('mfd'); if (el) el.classList.toggle('on', open); document.body.classList.toggle('mfd', open);
    if (open) { drawT = 9; draw(G); }
  }
  function nav(G, k) {
    const rows = rowsOf(G, page), r = rows[sel[page]];
    if (k === 'up') sel[page] = Math.max(0, sel[page] - 1);
    else if (k === 'down') sel[page] = Math.min(rows.length - 1, sel[page] + 1);
    else if (k === 'left' && r) r.dec(); else if (k === 'right' && r) r.inc();
    else if (k === 'next') page = (page + 1) % PAGES.length; else if (k === 'prev') page = (page + PAGES.length - 1) % PAGES.length;
    drawT = 9; draw(G);
  }
  /* chaque image (Game.updateHud) : manette, rafraîchissement 4 fois par seconde, suivi du plan après un arrêt */
  function tick(G, dt) {
    follow(G);
    if (open && !inRace(G)) setOpen(G, false);
    if (!open) { prevPad = {}; return; }
    const g = Input.firstPad ? Input.firstPad() : null;
    if (g) {
      const map = { 12: 'up', 13: 'down', 14: 'left', 15: 'right', 4: 'prev', 5: 'next' };
      for (const i in map) { const on = !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.5)); if (on && !prevPad[i]) nav(G, map[i]); prevPad[i] = on; }
    }
    drawT += dt; if (drawT >= 0.25) { drawT = 0; draw(G); }
  }

  /* ---------- clavier, souris ---------- */
  const typing = (e) => e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  const KEYS = { KeyI: 'up', KeyK: 'down', KeyJ: 'left', KeyL: 'right', KeyO: 'next' };
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || typing(e) || Input.actionOf(e.code)) return;
    const G = Game;
    if (e.code === 'KeyU' && !e.repeat) { if (open || inRace(G)) { e.preventDefault(); setOpen(G, !open); } return; }
    if (!open) return;
    if (KEYS[e.code]) { e.preventDefault(); nav(G, KEYS[e.code]); return; }
    const d = /^Digit([1-4])$/.exec(e.code); if (d && !e.repeat) { e.preventDefault(); page = +d[1] - 1; drawT = 9; draw(G); }
  }, true);
  document.addEventListener('pointerdown', (e) => {
    const t = e.target && e.target.closest ? e.target.closest('#mfd [data-mf]') : null; if (!t || !open) return;
    e.preventDefault(); e.stopPropagation(); const [k, v] = t.dataset.mf.split(':'), G = Game;
    if (k === 'p') { page = +v; drawT = 9; draw(G); return; }
    sel[page] = +v; if (k === 'd') nav(G, 'left'); else if (k === 'i') nav(G, 'right'); else { drawT = 9; draw(G); }
  }, true);
  Input.setCapture((i) => open && PAD_CAP.has(i));
  const el = document.createElement('div'); el.id = 'mfd'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'MFD'); document.body.appendChild(el);

  return { tick, plans, exitEst, toggle: (G) => setOpen(G, !open), close: (G) => setOpen(G, false), nav, get open() { return open; }, set page(v) { page = clamp(v | 0, 0, PAGES.length - 1); } };
})();

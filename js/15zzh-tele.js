'use strict';
/* =====================================================================
   Refonte R8 · AVANT-COURSE TÉLÉ ET HABILLAGE DE RETRANSMISSION
   - Avant-course (réglage « Avant-course télé » : Complet, Court, Non), passable d'un appui (touche, bouton, toucher) :
     survol du circuit à l'hélicoptère, carte météo et état de la piste, grille animée (places, numéros, noms) filmée
     au ras du sol, ordre de démarrer les moteurs sur les ovales ; puis le départ habituel (feux, tour de formation ou de lancement).
     Pendant l'avant-course, la course attend : le chrono de la grille (R.t) ne tourne pas, les voitures restent à leur place.
   - Habillage en course (réglage « Habillage télé ») : bandeaux « bagarre pour la 3e place · 0,4 s », meilleur tour,
     pénalités, dernier tour, drapeau à damier, neutralisations et drapeau rouge ; chrono de l'arrêt au stand du joueur.
     La bagarre filmée est mise en avant dans la colonne (classe .tvb, 15zzb-classement.js). Les bandeaux ont un voile
     sombre (lisibilité) et se placent là où ils ne couvrent ni la colonne ni la fenêtre relative.
   - Caméra télé (réglage « Caméra télé » : Non, Neutralisations, Toujours) : la caméra de retransmission (BCam) pendant les
     neutralisations, ou toute la course ; en « Toujours », quand tu ne conduis pas (pilote automatique, arrivée, abandon),
     elle suit la bagarre.
   Rien ici ne touche à la simulation ni à ses tirages : les bancs (courses, déterminisme) ne changent pas.
   ===================================================================== */
const Tele = (() => {
  const $id = (i) => document.getElementById(i);
  const opt = () => (typeof Save !== 'undefined' && Save.opt) || {};
  const fr = () => typeof I18N === 'undefined' || I18N.lang !== 'en';
  const dec = (v, n) => { const s = v.toFixed(n); return fr() ? s.replace('.', ',') : s; };
  const lapStr = (t) => fmtTime(t);          // comme partout ailleurs à l'écran (« 0:21.1 »)
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));
  const live = (c) => c && !c.absent && !c.gone && !c.out;
  const vRef = (G) => Track.total / lapRace(Track.def, G.curDisc);

  /* ===================== AVANT-COURSE ===================== */
  let I = null, ov = null;          // I : l'avant-course en cours ; ov : son calque
  const ovalTrack = () => { const d = Track.def; if (!d || !d.segs) return false; const A = d.segs.filter((s) => s[0] === 'A'); return A.length > 0 && A.every((s) => s[3] === A[0][3]) && d.segs.every((s) => s[0] === 'S' || s[0] === 'A'); };
  /* course rapide : l'avant-course présente un circuit qu'on découvre (version courte), une fois par circuit et par catégorie. Avant : 20 s à
     chaque course, même en rejouant dix fois la même. En carrière, chaque manche garde la sienne */
  const vus = new Set(), cle = (G) => (G.curDisc || DISC.stock).id + ':' + (Track.def && Track.def.id), rapide = (G) => G.mode === 'quick' && !G.special;
  function eligible(G) {
    const o = opt(), R = G.race;
    if (!o.tvintro || Replay.on.v || G.qualy || G.netRun || R.state !== 'grid') return false;          // course en ligne : départ commun, pas d'avant-course
    const sp = G.special; if (sp && (sp.id === 'ta' || sp.id === 'duo')) return false;          // contre-la-montre, duo : pas de grille à montrer
    if (rapide(G) && vus.has(cle(G))) return false;
    return G.cars.filter((c) => !c.absent).length > 1;
  }
  /* les plans : [début, fin, nom] (secondes) */
  function plan(G) {
    const D = G.curDisc || DISC.stock, us = typeof US_SERIES !== 'undefined' ? US_SERIES.has(D.id) : ovalTrack();          // R14 : « start your engines » dans les séries américaines, sur tous leurs circuits (avant : sur les tracés ovales, quelle que soit la série)
    const full = opt().tvintro === 2 && !rapide(G), oval = us && !(G.startMode === 'standing' || G.startMode === 'formation' || G.startMode === 'single' || G.startMode === 'flag');
    const S = []; let t = 0; const add = (k, d) => { S.push([t, t + d, k]); t += d; };
    /* Grand Prix : les premières lignes en grand, une par une, puis toute la grille ; et la stratégie conseillée (docs/PRESENTATION.md) */
    const gp = D.id === 'gp', rows = gp ? (full ? 5 : 3) : 0, st = gp && stratOf(G);
    if (full) { add('fly', 6); add('wx', 4); } else add('wx', gp ? 3 : 3.5);
    if (rows) add('rows', rows * (full ? 1.7 : 1.4));
    add('grid', gp ? (full ? 5 : 3.5) : full ? 8 : 5);
    if (st) add('strat', full ? 4 : 3);
    if (oval) add('eng', full ? 3.5 : 2.5); else add('me', full ? 2.5 : 1.5);
    return { S, T: t, oval, rows, st };
  }
  /* la stratégie conseillée : le meilleur plan de l'ingénieur ; null si la série ou l'époque n'a pas d'arrêt à prévoir */
  function stratOf(G) {
    const L = G.race.laps >= 4 ? MFD.plans(G, G.player) : []; if (!L.length || !(L[0].n || L[1])) return null;
    return L.slice(0, 2);
  }
  const tyre = (k) => { const i = Tyres.info(k); return '<i class="tvty" style="--c:' + i.col + '" title="' + esc(T(i.name)) + '">' + i.letter + '</i>'; };
  /* temps des qualifications : le temps de la pole, l'écart des autres ; rien sans séance */
  function qText(G, c) {
    const Q = G.qualyRes; if (!Q || !Q.length) return ''; const r = Q.find((x) => x.id === c.id), p = Q[0]; if (!r || !isFinite(r.t)) return '';
    return r === p ? lapStr(r.t) : r.seg === p.seg && isFinite(p.t) ? '+' + dec(r.t - p.t, 3) : (r.segName ? esc(r.segName) + ' · ' : '') + lapStr(r.t);
  }
  /* une ligne de grille en grand : les deux pilotes côte à côte */
  function rowCard(G, n) {
    const g = $id('tvRow'); if (!g) return;
    g.innerHTML = I.grid.slice(n * 2, n * 2 + 2).map((c, i) => [c, n * 2 + i + 1]).sort((a, b) => a[0].pj.lat - b[0].pj.lat).map(([c, pos]) => { const t = Meta.team(c.tm);          // chaque carte sous sa voiture : la caméra regarde vers l'arrière, les stands à droite
      return '<div class="' + (c === G.player ? 'me' : '') + '" style="--t:' + hex6(c.color) + '"><em>' + pos + '</em><p><small>#' + c.num + (t ? ' · ' + esc(T(t.name)) : '') + '</small><b>' + esc(c.name) + '</b><span>' + (Tyres.free() ? tyre(c.comp) : '') + (qText(G, c) || (pos === 1 ? T('En pole position') : T('Ligne {n}', { n: n + 1 }))) + '</span></p></div>'; }).join('');
    g.className = 'tvrow on';
  }
  function start(G) {
    if (I || !eligible(G)) return false;
    const P = plan(G); vus.add(cle(G));
    I = { t: 0, S: P.S, T: P.T, oval: P.oval, rows: P.rows, st: P.st, row: -1, k: '', grid: G.cars.filter((c) => !c.absent).sort((a, b) => a.rank - b.rank), s0: Track.wrap(G.player.pj.s + 60), cam0: ChaseCam.mode };
    G.intro = I;
    if (!ov) { ov = document.createElement('div'); ov.id = 'tvIntro'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', T('Avant-course')); document.body.appendChild(ov); ov.addEventListener('pointerdown', (e) => { if (!I) return; e.preventDefault(); e.stopPropagation(); skip(G); }); }
    ov.innerHTML = '<div class="tvcard" id="tvCard"></div><div class="tvrow" id="tvRow"></div><div class="tvgrid" id="tvGrid"></div><div class="tvskip" id="tvSkip"></div>';
    ov.classList.add('on'); document.body.classList.add('tvintro');
    skipHint(); return true;
  }
  function skipHint() { const e = $id('tvSkip'); if (e) e.innerHTML = (document.body.classList.contains('dev-pad') ? '<i class="pb pb-a">A</i>' : '<kbd>' + T('Entrée') + '</kbd>') + ' ' + T('Passer'); }
  function end(G) {
    if (!I) return; const c0 = I.cam0; I = null; G.intro = null;
    if (ov) { ov.classList.remove('on'); ov.innerHTML = ''; }
    document.body.classList.remove('tvintro');
    ChaseCam.mode = c0; ChaseCam.snap();
    const cam = G.camera; if (cam && Math.abs(cam.fov - 70) > 0.1) { cam.fov = 70; cam.updateProjectionMatrix(); }
  }
  function skip(G) { if (I) { I.skipped = true; end(G); } }
  /* carte du plan en cours */
  function card(G, k) {
    const c = $id('tvCard'), g = $id('tvGrid'); if (!c) return;
    const R = G.race, v = G.mode === 'career' && G.venue ? G.venue : null, def = Track.def || {};
    const title = v ? T(v.name) : G.special && G.special.daily ? T('DÉFI DU JOUR') : T('COURSE RAPIDE');
    const head = '<small>' + esc(title) + '</small><b>' + esc(T(def.name || '')) + '</b>';
    let h = '';
    if (k === 'fly') h = head + '<span>' + T('{n} tours', { n: R.laps }) + ' · ' + dec(R.laps * Track.total / 1000, 1) + ' km · ' + T('{n} voitures', { n: I.grid.length }) + '</span>';
    else if (k === 'wx') {
      const W = Weather, P = W.plan, sky = G.raceSky ? G.raceSky() : 'day', wet = W.wet;
      const sk = { night: 'Nuit', grey: 'Couvert', dusk: 'Crépuscule', hot: 'Canicule' }[sky] || 'Ensoleillé';
      const st = wet > 0.6 ? 'Piste mouillée' : wet > 0.15 ? 'Piste humide' : 'Piste sèche';
      const fc = P.forecast > 0 ? T('Pluie : {p} %', { p: Math.round(P.forecast * 100) }) : T('Pas de pluie annoncée');
      h = (opt().tvintro === 2 && !rapide(G) ? '' : head) + '<i class="tvwx">' + T('MÉTÉO ET PISTE') + '</i><div class="tvrows">' +
        '<div><span>' + T('Ciel') + '</span><em>' + T(sk) + '</em></div><div><span>' + T('Air · piste') + '</span><em>' + Math.round(W.tAir) + ' °C · ' + Math.round(W.tTrack) + ' °C</em></div>' +
        '<div><span>' + T('Vent') + '</span><em>' + Math.round(W.windSpd * 3.6) + ' km/h</em></div><div><span>' + T('État') + '</span><em>' + T(st) + '</em></div><div><span>' + T('Prévision') + '</span><em>' + fc + '</em></div></div>';
    } else if (k === 'grid') h = I.rows ? '' : '<i class="tvwx">' + T('LA GRILLE') + '</i>';
    else if (k === 'strat') h = '<i class="tvwx">' + T('STRATÉGIE CONSEILLÉE') + '</i>' + I.st.map((p, i) => '<div class="tvst' + (i ? ' alt' : '') + '"><u>' + T('Plan {p}', { p: 'AB'[i] }) + '</u>' + tyre(G.player.comp) + (p.n ? p.laps.map((l, j) => '<s>' + T('tour {n}', { n: l }) + '</s>' + tyre(p.comps[j])).join('') : '<s>' + T('Sans arrêt') + '</s>') + '</div>').join('');
    else if (k === 'eng') h = '<b class="tveng">' + T('Pilotes, démarrez vos moteurs !') + '</b>';
    else if (k === 'me') { const p = G.player; h = '<i class="tvwx">' + T('TON DÉPART') + '</i><b>' + T('{r} sur la grille', { r: ord(p.rank) }) + '</b><span>#' + p.num + ' ' + esc(p.name) + '</span>'; }
    c.innerHTML = h; c.className = 'tvcard k-' + k + (h ? '' : ' vide'); { const r = $id('tvRow'); if (r && k !== 'rows') { r.className = 'tvrow'; r.innerHTML = ''; } }
    if (g) {
      if (k === 'grid') {
        g.innerHTML = I.grid.map((c2, i) => '<div class="' + (c2 === G.player ? 'me' : '') + '" style="animation-delay:' + Math.min(2.4, i * 0.09).toFixed(2) + 's"><b>' + (i + 1) + '</b><i style="background:' + hex6(c2.color) + '"></i><small>' + c2.num + '</small><span>' + esc(c2.name) + '</span>' + (I.rows && Tyres.free() ? tyre(c2.comp) : '') + '</div>').join('');
        g.classList.toggle('gp', !!I.rows);
        g.classList.add('on');
      } else g.classList.remove('on');
    }
  }
  /* caméras de l'avant-course (aucune n'utilise le hasard de la course) */
  const _f = {};
  function camera(G, dt) {
    const cam = G.camera; if (!cam || !I) return;
    const cur = I.S.find((x) => I.t >= x[0] && I.t < x[1]) || I.S[I.S.length - 1], k = cur[2], u = I.t - cur[0], d = cur[1] - cur[0];
    const fov = (f) => { if (Math.abs(cam.fov - f) > 0.1) { cam.fov = f; cam.updateProjectionMatrix(); } };
    const p = G.player, lead = I.grid[0] || p;
    if (k === 'fly') {          // survol : l'hélicoptère suit la piste, haut et décalé vers l'extérieur
      const spd = clamp(Track.total / 7, 50, 170), s = I.s0 + u * spd, f = Track.frame(s, _f), a = Track.frame(s + 90, {});
      cam.position.set(f.x - f.lx * 55, (p.y || 0) + 48 + Track.elevAt(s), f.z - f.lz * 55); cam.lookAt(a.x, (p.y || 0) + Track.elevAt(s + 90), a.z); fov(52);
    } else if (k === 'wx') { BCam.heli(lead, cam, 3 + u * 0.7); }
    else if (k === 'rows') {          // une ligne après l'autre : la caméra avance devant les deux voitures, puis passe à la suivante
      const n = Math.min(I.rows - 1, Math.floor(u / d * I.rows)), f1 = clamp(u / d * I.rows - n, 0, 1), a = I.grid[n * 2] || lead, s = a.dist + 9.5 - 1.6 * f1, f = Track.frame(s, _f), b = Track.frame(a.dist - 5, {});
      const y0 = (p.y || 0) + Track.elevAt(s), l = 0.5 - f1; cam.position.set(f.x + f.lx * l, y0 + 1.35, f.z + f.lz * l); cam.lookAt(b.x, y0 + 0.55, b.z); fov(46);
      if (n !== I.row) { I.row = n; I.k = k; card(G, k); rowCard(G, n); }
    } else if (k === 'strat') BCam.heli(p, cam, 4 + u * 0.5);
    else if (k === 'grid') {          // travelling le long de la grille, de la pole au fond
      const back = I.grid[I.grid.length - 1] || p, sA = lead.dist + 6, sB = back.dist - 4, s = sA + (sB - sA) * clamp(u / d, 0, 1), f = Track.frame(s, _f), b = Track.frame(s - 10, {});
      cam.position.set(f.x + f.lx * (Track.HW + 3), (p.y || 0) + 2.4 + Track.elevAt(s), f.z + f.lz * (Track.HW + 3)); cam.lookAt(b.x, (p.y || 0) + 0.8 + Track.elevAt(s - 10), b.z); fov(48);
    } else {          // moteurs / ton départ : devant ta voiture, au ras du capot
      const fx = Math.sin(p.th), fz = Math.cos(p.th), sx = Math.cos(p.th), sz = -Math.sin(p.th), r = 7 - u * 0.6;
      cam.position.set(p.x + fx * r + sx * 2.2, p.y + 1.2, p.z + fz * r + sz * 2.2); cam.lookAt(p.x, p.y + 0.8, p.z); fov(55);
    }
    if (k !== I.k) { I.k = k; card(G, k); if (k === 'eng' && typeof Sound !== 'undefined' && Sound.beep) Sound.beep(110, 0.6, 0.18); }
  }
  function introTick(G, dt) {
    if (!I) return;
    if (G.race.state !== 'grid' || Replay.on.v) { end(G); return; }
    if (!G.paused) I.t += dt;          // la pause seule fige l'avant-course (un drapeau d'écran resté levé ne doit pas la bloquer)
    camera(G, dt);
    if (I.t >= I.T) end(G);
  }

  /* ===================== HABILLAGE EN COURSE ===================== */
  let box = null, pitEl = null, flagEl = null;
  const H = { q: [], cur: null, t: 0, best: Infinity, penN: 0, rcN: 0, batT: 0, lastBat: -99, fin: 0, last: 0, pit: null, flag: '' };
  function dom() {
    if (box) return;
    box = document.createElement('div'); box.id = 'tvg'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box);
    pitEl = document.createElement('div'); pitEl.id = 'tvPit'; document.body.appendChild(pitEl);
    flagEl = document.createElement('div'); flagEl.id = 'tvFlag'; document.body.appendChild(flagEl);
  }
  function reset() { H.q.length = 0; H.cur = null; H.t = 0; H.best = Infinity; H.penN = 0; H.rcN = 0; H.batT = 0; H.lastBat = -99; H.fin = 0; H.last = 0; H.pit = null; H.flag = ''; if (box) { box.className = ''; box.innerHTML = ''; } if (pitEl) pitEl.className = ''; if (flagEl) flagEl.className = ''; Game.tvBattle = null; }
  /* un bandeau : k (sorte), html, durée, priorité (plus grand d'abord) */
  function push(k, html, dur, pr) {
    const o = opt(); if (!o.msgs && k !== 'fin' && !(k === 'last' && !(o.radio && o.chat))) return;          // Essentiels : le drapeau à damier ; le dernier tour si la radio ne l'annonce pas
    if (H.q.some((x) => x.k === k && x.html === html)) return; H.q.push({ k, html, dur, pr }); H.q.sort((a, b) => b.pr - a.pr);
  }
  const who = (c) => '<i style="background:' + hex6(c.color) + '"></i><small>' + c.num + '</small> ' + esc(c.tag || c.name);
  /* rectangles à ne pas couvrir : la colonne et la fenêtre relative */
  function keepOut() { const r = []; for (const id of ['tower', 'relative']) { const e = $id(id); if (!e) continue; const b = e.getBoundingClientRect(); if (b.width > 2 && b.height > 2 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none') r.push(b); } return r; }
  const hit = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const SLIDE = 18;          // le glissement de l'animation tvIn (css/style.css : translateX(-18px))
  /* place un bandeau hors de la colonne et de la fenêtre relative (et de l'autre bandeau affiché) ; s'il n'y a aucune place libre, il reste caché plutôt que de les masquer */
  function place(el, other) {
    const K = keepOut(), A = other && other.classList.contains('on') && other.style.visibility !== 'hidden' ? K.concat([other.getBoundingClientRect()]) : K;
    el.style.top = ''; el.style.bottom = ''; el.style.left = ''; el.style.visibility = '';
    const W = innerWidth, Hh = innerHeight, w = el.offsetWidth, h = el.offsetHeight, tw = K[0];
    const spots = [[W / 2 - w / 2, Hh * 0.74 - h], [W / 2 - w / 2, Hh * 0.17], [W / 2 - w / 2, Hh * 0.6 - h], [tw ? tw.right + 24 : 12, Hh * 0.17], [tw ? tw.right + 24 : 12, Hh * 0.74 - h]];
    if (document.body.classList.contains('cockpit')) spots.push(spots.shift());          // vue cockpit (finitions 9) : le bas de l'écran est au volant, le bandeau commence en haut
    for (const [x, y] of spots) {
      if (x < 0 || x + w > W) continue;
      const r = { left: x - SLIDE, right: x + w, top: y, bottom: y + h };          // refonte R16 : le bandeau entre en glissant de la gauche (tvIn) ; il ne doit pas mordre la colonne pendant ce temps
      if (!A.some((k) => hit(r, k))) { el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px'; return true; }
    }
    el.style.visibility = 'hidden'; return false;
  }
  /* la colonne ou la fenêtre relative a pu changer de taille depuis : on revérifie */
  function keepClear(el, other) {
    if (!el || !el.classList.contains('on')) return;
    const b = el.getBoundingClientRect();
    if (el.style.visibility === 'hidden' || keepOut().some((k) => hit(b, k))) place(el, other);
  }
  function battle(G) {
    const o = G.order, v = vRef(G), n = Math.min(o.length, 14); let best = null;
    for (let i = 1; i < n; i++) {
      const a = o[i - 1], b = o[i]; if (!live(a) || !live(b) || a.pit || b.pit || a.finished || b.finished) continue;
      const gap = (a.dist - b.dist) / v; if (gap > 0 && gap < 0.8) { best = { a, b, gap, pos: a.rank }; break; }
    }
    return best;
  }
  function gfxTick(G, dt) {
    const R = G.race, o = opt(), on = !!o.tvgfx && !Replay.on.v && (R.state === 'green' || R.state === 'finished') && !I && !G.qualy;
    if (!on) { if (box && box.className) { box.className = ''; G.tvBattle = null; } if (pitEl && pitEl.className) pitEl.className = ''; if (flagEl && flagEl.className) flagEl.className = ''; return; }
    dom();
    const p = G.player, rt = G.time - (R.greenTime || 0), rolling = R.rolling || R.formation;
    /* évènements (au plus 4 fois par seconde) */
    H.t -= dt;
    if (H.t <= 0) {
      H.t = 0.25;
      /* meilleur tour de la course */
      if (!rolling && Sport.of(G).chrono) { let bc = null, bt = H.best; for (const c of G.cars) if (!c.absent && isFinite(c.bestLap) && c.bestLap < bt - 1e-4) { bt = c.bestLap; bc = c; } if (bc) { const first = H.best === Infinity; H.best = bt; if (!first || rt > 20) push('fl', '<u class="fl">' + T('MEILLEUR TOUR') + '</u>' + who(bc) + ' <b>' + lapStr(bt) + '</b>', 4, 3); } }
      /* pénalités */
      const L = G.penLog || []; while (H.penN < L.length) { const e = L[H.penN++], c = G.cars[e.id]; if (c) push('pen', '<u class="pen">' + T('PÉNALITÉ') + '</u>' + who(c) + ' <b>' + esc(T((Rules.WHY && Rules.WHY[e.why]) || e.why)) + '</b>', 4.5, 5); }
      /* direction de course : incidents, enquêtes (15zzzj-direction.js) */
      const M = G.rcLog || []; H.rcN = Math.min(H.rcN, M.length); while (H.rcN < M.length) { const e = M[H.rcN++], a = G.cars[e.a], b = G.cars[e.b], K = Rules.RC[e.k]; if (a && K && G.time - e.t < 6 && Rules.rcNear(G, b ? [e.a, e.b] : [e.a])) push('rc', '<u class="rc ' + K[1] + '">' + T(K[0]) + '</u>' + who(a) + (b ? ' <em>·</em> ' + who(b) : ''), 3.5, 4); }
      /* dernier tour, drapeau à damier */
      const ld = G.order.find((c) => !c.gone && !c.out && !c.absent);
      if (ld && R.laps > 1 && !rolling && ld.lapNo === R.laps && !H.last && R.state === 'green') { H.last = 1; push('last', '<u class="w">' + T('DERNIER TOUR') + '</u>' + who(ld) + ' ' + T('en tête'), 3.5, 4); }
      if ((R.finishCount || 0) > 0 && !H.fin) { H.fin = 1; const w = G.cars.find((c) => c.finishPos === 1) || ld; if (w) push('fin', '<u class="chk">' + T('DRAPEAU À DAMIER') + '</u>' + who(w) + ' ' + T('gagne'), 5, 6); }
      /* bagarre filmée : toutes les ~20 s, la plus haute place disputée à moins de 0,8 s */
      if (R.state === 'green' && !rolling && R.flag !== 'yellow' && rt > 20 && G.time - H.lastBat > 20 && !(H.cur && H.cur.k === 'bat')) {
        const b = battle(G); if (b) { H.lastBat = G.time; G.tvBattle = { ids: [b.a.id, b.b.id], until: G.time + 6 }; push('bat', '<u class="bat">' + (b.pos === 1 ? T('BAGARRE POUR LA TÊTE') : T('BAGARRE POUR LA {p} PLACE', { p: ord(b.pos).toUpperCase() })) + ' · ' + dec(b.gap, 1) + ' s</u>' + who(b.b) + ' <em>▸</em> ' + who(b.a), 5, 2); G.towerT = 9; }
      }
      if (G.tvBattle && G.time > G.tvBattle.until) { G.tvBattle = null; G.towerT = 9; }
      /* drapeaux : neutralisation, drapeau rouge */
      const fl = R.red ? 'red' : R.flag === 'yellow' && R.cphase && !rolling ? 'yel' : '';
      if (fl !== H.flag) { H.flag = fl; flagEl.className = fl ? 'on ' + fl : ''; flagEl.textContent = fl === 'red' ? T('DRAPEAU ROUGE') : fl ? T('NEUTRALISATION') + (Incidents && Incidents.vsc ? ' · VSC' : ' · ' + T('voiture de sécurité')) : ''; if (fl) place(flagEl); }
      /* chrono de l'arrêt au stand du joueur */
      const st = p.pit && p.pit.stage;
      if (st === 'service' && !H.pit) H.pit = { t0: G.time, end: 0 };
      if (H.pit && st !== 'service' && !H.pit.end) H.pit.end = G.time;
      if (H.pit) {
        const tt = (H.pit.end || G.time) - H.pit.t0;
        pitEl.innerHTML = '<u>' + T('ARRÊT AU STAND') + '</u><b>' + dec(tt, 1) + ' s</b>';
        if (!pitEl.classList.contains('on')) { pitEl.className = 'on'; place(pitEl, box); }
        if (H.pit.end && G.time - H.pit.end > 3.5) { H.pit = null; pitEl.className = ''; }
      }
      keepClear(box, pitEl); keepClear(pitEl, box);
    }
    /* le bandeau en cours, puis le suivant */
    if (H.cur) { H.cur.left -= dt; if (H.cur.left <= 0) { H.cur = null; box.className = ''; } }
    if (!H.cur && H.q.length) { H.cur = H.q.shift(); H.cur.left = H.cur.dur; box.innerHTML = H.cur.html; box.className = 'on k-' + H.cur.k; place(box, pitEl); }
  }

  /* ===================== CAMÉRA TÉLÉ ===================== */
  let tvOwn = false, tvPrev = 0;
  function camTick(G) {
    const R = G.race, m = opt().tvcam | 0, p = G.player;
    const neut = R.state === 'green' && R.flag === 'yellow' && !!R.cphase && !R.rolling && !R.formation;
    const want = !I && !Replay.on.v && R.state !== 'menu' && R.state !== 'qualy' && ((m === 1 && neut) || (m === 2 && (R.state === 'green' || R.state === 'finished')));
    if (want && !tvOwn) { tvOwn = true; tvPrev = ChaseCam.mode; if (ChaseCam.mode < 4) ChaseCam.mode = 4; }
    else if (!want && tvOwn) { tvOwn = false; ChaseCam.mode = tvPrev; ChaseCam.snap(); }
    void p;
  }
  /* la voiture filmée : la tienne ; en « Toujours », si tu ne conduis pas, la bagarre en cours */
  function subject(G) {
    const p = G.player; if (!tvOwn || (opt().tvcam | 0) !== 2) return p;
    const free = p._autoOn || p.finished || p.out || p.gone; if (!free) return p;
    const b = G.tvBattle; return (b && G.cars[b.ids[1]]) || G.order.find((c) => live(c) && !c.finished) || p;
  }

  /* ===================== CLAVIER, MANETTE ===================== */
  let padPrev = false;
  function onKey(e) {
    if (!I || e.repeat) return;
    if (['ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'].includes(e.code)) return;
    e.preventDefault(); e.stopImmediatePropagation(); skip(Game);
  }
  function padTick(G) {
    const g = typeof Input !== 'undefined' && Input.firstPad ? Input.firstPad() : null;
    const any = !!g && [0, 1, 2, 3, 9].some((i) => g.buttons[i] && g.buttons[i].pressed);
    if (any && !padPrev && I) skip(G);
    padPrev = any;
  }
  /* ===================== BRANCHEMENTS (appelés par le cœur) ===================== */
  function tick(G, dt) { padTick(G); introTick(G, dt); gfxTick(G, dt); camTick(G); }
  function init() { window.addEventListener('keydown', onKey, true); }
  /* une grille de course est prête (Game.beginRace, Qualy.go) : l'avant-course si le réglage le veut */
  function want(G) { return start(G); }
  return { init, tick, want, oublie: () => vus.clear(), skip: () => skip(Game), reset, subject, get on() { return !!I; }, get intro() { return I; } };
})();

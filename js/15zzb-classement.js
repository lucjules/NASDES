'use strict';
/* =====================================================================
   Refonte R1 · Classement complet, fenêtre « autour de moi », classement plein écran
   - tour de classement (#tower) : tous les pilotes, façon retransmission ; si la hauteur manque, le haut
     du classement reste affiché et le reste se resserre autour de toi (et de ton rival en carrière) ;
   - écart au leader ou intervalle avec la voiture de devant (touche G, bouton R3, clic sur l'en-tête) ;
     audit 8 (lot D) : la même touche passe aussi au dernier tour (violet = meilleur tour de la course, vert = meilleur tour du pilote)
     et aux secteurs (trois barrettes : violet, vert, jaune, comme à la télé ; grisées pour le tour d'avant) ;
   - encart des chronos (#chrono) : meilleur temps de la course dans chaque secteur et son auteur, meilleur tour, tour idéal
     (somme des meilleurs secteurs) et ton tour idéal ; tes secteurs colorés en direct sous ton chrono (#lapSec) ;
   - fenêtre relative (#relative) : 3 voitures devant, 3 derrière, dans l'ordre de la PISTE ;
   - classement plein écran (#standings) : Tab maintenu, bouton L3 maintenu, ou clic sur ⤢.
   Remplace l'ancien Game.drawTower (7 premiers + rival + toi) et sa surcouche de qualifications
   (15za-joueur.js) : plus de surcouche, Game.drawTower appelle directement Classement.tower.
   ===================================================================== */
const Classement = (() => {
  const PURPLE = '#c77dff';
  const LETTER_EN = { soft: 'S', med: 'M', hard: 'H', rain: 'W', inter: 'I' };
  let held = false, padHeld = false, padL3 = false, l3T = 0, pinned = false, padR3 = false, fullT = 9, fitN = 99, fitT = -1e9, fitV = -1, fitDirty = true;
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const put = (el, h) => { if (el && el._h !== h) { el._h = h; el.innerHTML = h; } };
  const lapOf = (x) => (x && isFinite(x.lastLap) && x.lastLap > 0 && x.lastLap < 1e6 ? x.lastLap : 0);
  const vRef = (G) => { const a = G.order[0], t = lapOf(a); return Track.total / (t ? Math.min(t, 1.15 * a.bestLap) : lapRace(Track.def, G.curDisc)); };          // allure du meneur, comme Game.gapText : la somme des intervalles donne l'écart affiché
  const noSec = (G) => NO_SECTORS.has((G.curDisc || {}).id);          // séries sans chronos par secteur
  const special = (G) => !!(G.derby || (G.curDisc && G.curDisc.scoring === 'drift'));        // derby, drift : écarts propres au mode (15zd-modes.js)
  const letter = (c) => { const k = Tyres.info(c.comp); return I18N.lang === 'en' ? (k.single ? 'S' : LETTER_EN[k.id]) || k.letter : k.letter; };
  const tyreAge = (c) => Math.max(0, (c.lapNo || 1) - Math.max(1, c.lastTyreLap != null && c.lastTyreLap > -90 ? c.lastTyreLap : 1));
  const t3 = (t) => { if (!isFinite(t) || t <= 0) return '—'; const m = Math.floor(t / 60), s = t - m * 60; return (m ? m + ':' + (s < 10 ? '0' : '') : '') + dec(s, 3); };          // B45
  const lapsDone = (G, c) => (c.finished ? G.race.laps : Math.max(0, Math.min(G.race.laps, c.lapIdx | 0)));

  /* ---------- écarts ---------- */
  /* intervalle avec la voiture classée juste devant (o[i - 1]) */
  function interval(G, o, i) {
    const c = o[i], a = o[i - 1], L = Track.total, R = G.race;
    if (c.dsq) return T('DSQ');
    if ((c.gone || c.out) && !c.finished) return T('ABD');
    if (!a) return G.gapText(c);
    if (c.finished) return fmtGap(Math.max(0, c.finishTime - a.finishTime));          // B44
    const v = vRef(G);
    if (a.finished) {
      const d = (isFinite(a.finishDist) ? a.finishDist : a.dist) - c.dist;
      if (d >= L) { const n = Math.floor(d / L); return '+' + n + ' ' + T(n > 1 ? 'tours' : 'tour'); }
      return fmtGap(Math.max(0, G.time - R.greenTime + (R.tOff || 0) - a.finishTime + Math.max(0, d) / v));
    }
    if (R.state === 'grid' || R.state === 'countdown') return '—';          // pas d'écart avant le départ
    const d = a.dist - c.dist;
    if (d >= L) { const n = Math.floor(d / L); return '+' + n + ' ' + T(n > 1 ? 'tours' : 'tour'); }
    return fmtGap(Math.max(0, d / v));          // B44
  }
  /* colonne de la tour : 0 écart au leader, 1 intervalle, 2 dernier tour, 3 secteurs (audit 8, lot D) */
  const colMode = (G) => (special(G) ? 0 : (G.profile.opt.twGap | 0) % (noSec(G) ? 3 : 4));
  const COL_HD = ['ÉCART AU LEADER', 'INTERVALLE', 'DERNIER TOUR', 'SECTEURS'];
  /* dernier tour d'un pilote : violet si c'est le meilleur tour de la course, vert si c'est son meilleur */
  function lastCell(G, c) {
    const t = c.lastLap, fl = G.race.fl; if (!isFinite(t) || t <= 0) return '<em>—</em>';
    return '<em class="' + (fl && fl.c === c && Math.abs(fl.t - t) < 1e-6 ? 'ob' : t <= c.bestLap + 1e-6 ? 'pb' : '') + '">' + t3(t) + '</em>';
  }
  /* secteurs d'un pilote : ceux du tour en cours en couleur, ceux du tour d'avant grisés */
  function secCell(c) {
    let h = '<em class="sc">';
    for (let k = 0; k < 3; k++) {
      const n = c.secLap ? c.secLap[k] : -1, cl = c.secCls ? c.secCls[k] : '';
      h += '<s class="' + (n >= 0 && n === c.lapIdx ? cl : n >= 0 && n === c.lapIdx - 1 ? cl + ' od' : '') + '" title="' + T(cl === 'ob' ? 'Meilleur secteur de la course' : cl === 'pb' ? 'Son meilleur secteur' : 'Secteur plus lent') + '">' + (cl === 'ob' ? '★' : cl === 'pb' ? '✓' : cl === 'sl' ? '–' : '') + '</s>';          /* B67 : lettre en plus de la couleur */
    }
    return h + '</em>';
  }

  /* ---------- repères communs ---------- */
  function marks(G, o) {
    let fl = null, nComp = 0, stops = false; const seen = {};
    for (const c of o) {
      if (isFinite(c.bestLap) && (!fl || c.bestLap < fl.bestLap)) fl = c;
      if (!c.gone && !seen[c.comp]) { seen[c.comp] = 1; nComp++; }
      if (c.pitStops > 0 && Sport.of(G).stops === 'plan') stops = true;          // sports où l'on ne fait que réparer : ni gomme ni nombre d'arrêts à suivre
    }
    return { fl, tyres: nComp > 1 || stops || (G.race.laps >= 8 && !NO_STOPS.has((G.curDisc || {}).id)) };
  }
  const stand = () => T(Sport.of(Game).stops === 'plan' ? 'STAND' : 'RÉPARE');          // camions monstres, terre, karting : pas d'arrêt aux stands, une réparation
  /* état : abandon > aux stands > pénalité > meilleur tour */
  function status(c, fl) {
    if (c.dsq) return ['ab', T('DSQ')];
    if (c.elim && Game.qm) return ['ab', ''];          // élimination : « ÉLIMINÉ » est déjà dans la colonne des écarts
    if ((c.gone || c.out) && !c.finished) return ['ab', T('ABD')];
    if (c.pit) return ['pit', stand()];
    if (c.pen) return ['pen', c.pen.serving ? T('PÉN.') : c.pen.k === 'sg' ? T('S&G') : '⚠'];          // passage par les stands ou stop-and-go à faire
    { const ps = (c.penS || 0) + (c.penF || 0); if (ps > 0) return ['pen', '+' + ps + 's']; }          // audit 8 (lot E) : secondes à purger ou ajoutées à l'arrivée
    if (c === fl) return ['fl', '◷'];
    return ['', ''];
  }

  /* place disponible : nombre de rangées qui tiennent sous le haut de la tour (relu au redimensionnement, et toutes les 2 s) */
  function rowsFit(G, el) {
    const now = performance.now(); if (!fitDirty && now - fitT < 2000 && fitV === ChaseCam.mode) return fitN;
    fitDirty = false; fitT = now; fitV = ChaseCam.mode;
    const q = el.getBoundingClientRect(), r = { left: q.left - (el._px || 0), right: q.right - (el._px || 0), top: q.top - (el._py || 0), width: q.width }, rw = el.querySelector('.row'), hd = el.querySelector('.hd');
    const rh = rw ? rw.getBoundingClientRect().height : 0;
    if (!r.width || !rh) { fitT = 0; return (fitN = 99); }          // pas encore de rangée : on remesurera dès la prochaine image (avant : 99 rangées gardées 2 s, la tour passait sur la barre d'aide)
    let bottom = innerHeight - 14;          // s'arrête au-dessus des widgets du coin bas gauche (4 pneus, schéma des dégâts) au lieu de passer dessous
    for (const id of ['tyres', 'carMap', 'help', 'minimap', 'steerZone', 'pedalZone']) { const w = $(id); if (!w || getComputedStyle(w).display === 'none') continue; const b = w.getBoundingClientRect(); if (b.height && b.left < r.right && b.right > r.left && b.top > r.top + 60) bottom = Math.min(bottom, b.top - 8); }
    /* en course, il s'arrête au-dessus de l'horizon : plus bas, il cachait la route trois secondes plus loin dans tous les virages à gauche (un ovale, c'est la moitié du tour) */
    if (!document.body.classList.contains('touch') && G.race.state !== 'qualy' && !el.classList.contains('lfree')) bottom = Math.min(bottom, innerHeight * (ChaseCam.mode >= 5 ? 0.385 : 0.43));          // vues Embarquées : elles regardent un peu plus bas
    fitN = Math.floor((bottom - r.top - (hd ? hd.getBoundingClientRect().height : 0) - 14) / rh); if (fitN < 2) fitN = 4;          // place comptée sous le compteur ; s'il n'y en a pas du tout, la tour va se ranger ailleurs (15zzzk-place.js)
    if (document.body.classList.contains('touch')) fitN = Math.min(fitN, 6);
    return fitN;
  }
  /* rangées à montrer quand tout ne tient pas : le podium, puis toi, puis ton rival, puis tes voisins ; un séparateur vaut ~1/3 de rangée */
  function pick(n, max, pi, ri) {
    const out = []; if (n <= max) { for (let i = 0; i < n; i++) out.push(i); return out; }
    const pr = max < 5 ? [0] : [0, 1, 2]; if (pi >= 0) pr.push(pi); if (ri >= 0) pr.push(ri);
    if (pi >= 0) for (let k = 1; k < n; k++) { if (pi - k >= 0) pr.push(pi - k); if (pi + k < n) pr.push(pi + k); }
    else for (let k = 3; k < n; k++) pr.push(k);
    const set = new Set();
    const cost = () => { const a = [...set].sort((x, y) => x - y); let s = a.length, prev = -1; for (const i of a) { if (i > prev + 1) s += 0.35; prev = i; } return s; };
    for (const i of pr) { if (set.has(i) || i >= n) continue; set.add(i); if (i !== pi && !(max >= 5 && i < 3) && cost() > max) { set.delete(i); break; } }        // le podium et toi : toujours
    return [...set].sort((x, y) => x - y);
  }

  /* « ! » rouge devant le nom : ce pilote t'en veut (Humeur, 10-ai.js) ; le classement complet (Tab) l'écrit en toutes lettres */
  const angry = (G, c) => (Humeur.toYou(G, c) > 0 ? '<mark class="hm">!</mark>' : '');
  const temper = (G, c) => { const a = c.ai, y = Humeur.toYou(G, c); return a && y && c !== G.player ? ' <small class="hmt"><mark class="hm">' + T(y > 0 ? 't\'en veut' : 'se méfie de toi') + '</mark></small>' : ''; };

  /* ---------- tour de classement ---------- */
  function row(G, o, i, M, cm, rv) {
    const c = o[i], p = G.player, [sc, st] = status(c, M.fl), dd = c.grid ? c.grid - c.rank : 0;
    const cls = 'row' + (c === p ? ' me' : '') + (sc === 'ab' ? ' ab' : '') + (c === M.fl ? ' fl' : '') + (G.tvBattle && G.tvBattle.ids.includes(c.id) ? ' tvb' : '');          // R8 : la bagarre filmée
    const cp = Tyres.info(c.comp);
    return '<div class="' + cls + '"><b>' + c.rank + '</b>' +
      '<small class="d' + (dd > 0 ? ' up">▲' + dd : dd < 0 ? ' dn">▼' + (-dd) : '">') + '</small>' +
      '<i style="background:' + hex6(c.color) + '"></i><small class="n">' + c.num + '</small>' +
      '<span title="' + esc(c.name || c.tag) + '">' + (c.id === rv ? '★ ' : '') + angry(G, c) + esc(nomCourt(c.name || c.tag).slice(0, 11)) + '</span>' + (cm === 2 ? lastCell(G, c) : cm === 3 ? secCell(c) : '<em>' + (cm === 1 ? interval(G, o, i) : G.gapText(c)) + '</em>') +
      (M.tyres ? '<small class="y" title="' + esc(T(cp.name)) + '" aria-label="' + esc(T(cp.name)) + '" style="color:' + cp.col + '">' + letter(c) + '<sub>' + tyreAge(c) + '</sub><u' + ((c.tire || 0) > CFG.tire.cliff ? ' class="cl"' : '') + ' style="width:' + Math.round(20 * (1 - (c.tire || 0))) + 'px"></u></small><small class="s">' + (c.pitStops || '') + '</small>' : '') +          // audit 8 (lot B) : trait d'usure sous la gomme (vie restante), rouge passé la falaise
      '<small class="x ' + sc + '">' + st + '</small></div>';
  }
  /* qualifications, façon télé (Qualy.board, js/15zzy-qualifs.js) : la partie en cours (chrono, ligne d'élimination, tour lancé en cours ●,
     amélioration en vert, meilleur temps en violet), puis les éliminés en gris */
  function qualyHtml(G, el) {
    const B = Qualy.board(G), p = G.player; if (!B) return '';
    const n = B.rows.length, pi = B.rows.findIndex((r) => r.c === p), idx = pick(n, rowsFit(G, el), pi, -1);
    let h = '<div class="hd qh"><span>' + esc(B.name) + '</span><b>' + B.clock + '</b></div>', prev = -1, elSaid = false;
    for (const i of idx) {
      const r = B.rows[i], c = r.c;
      if (i > prev + 1) h += '<div class="gap"></div>';
      else if (B.keep && i === B.keep && !r.el) h += '<div class="cut"></div>';
      if (r.el && !elSaid) { elSaid = true; h += '<div class="elh">' + T('ÉLIMINÉS') + '</div>'; }
      const qm2 = (G.profile.opt.twGap | 0) % 3, prev2 = idx[idx.indexOf(i) - 1], qtxt = r.el || !isFinite(r.t) ? r.txt : qm2 === 1 && prev2 != null && isFinite(B.rows[prev2].t) && !B.rows[prev2].el ? '+' + dec(r.t - B.rows[prev2].t, 3) : qm2 === 2 ? t3(r.t) : r.txt;          // G en qualifications : écart pole / intervalle / meilleur temps
      h += '<div class="row q' + (c === p ? ' me' : '') + (r.ko ? ' ko' : '') + (r.el ? ' el' : '') + (r.fl ? ' ' + r.fl : '') + '"><b>' + r.pos + '</b><i style="background:' + hex6(c.color) + '"></i>' +
        '<small class="n">' + c.num + '</small><span>' + esc(c.tag) + '</span><small class="rn' + (r.pit ? ' p' : '') + '">' + (r.run ? '●' : r.pit ? 'P' : '') + '</small><em>' + qtxt + '</em>' + (B.tyres ? '<small class="y" style="color:' + Tyres.info(c.comp).col + '">' + (r.pit && r.txt === '—' ? '' : letter(c)) + '</small>' : '') + '</div>';
      prev = i;
    }
    return h;
  }
  function tower(G) {
    const R = G.race, el = $('tower'), p0 = G.player; if (!el) return;
    if (R.state === 'qualy' && G.qualy) { el.classList.add('nt'); el.classList.toggle('qt', !!G.qualy.gar); put(el, qualyHtml(G, el)); return; }
    if (!R.gridSet && R.state !== 'menu') { for (const c of G.order) c.grid = c.rank; R.gridSet = true; G.startRank = p0.grid; }        // place de départ (après les qualifications, le cas échéant)
    const o = G.order, n = o.length, p = G.player, rv = G.mode === 'career' && G.career ? G.career.rival : -1, cm = colMode(G), M = marks(G, o);
    /* ta ligne est la seule place où se lit ton rang : plus grande, et dessous l'écart avec la voiture de devant et celle de derrière (gapA, gapB : Game.updateHud) */
    const mot = (x) => x.replace(/ (\p{L}+)$/u, '<i> $1</i>');          // « devant », « derrière » : cachés sur un très petit téléphone, la flèche le dit déjà
    const ga = $('gapA')._v || '', gb = $('gapB')._v || '', duel = ga || gb ? '<div class="me2"><s>' + mot(esc(ga)) + '</s><s>' + mot(esc(gb)) + '</s></div>' : '';
    let max = rowsFit(G, el); if (G.profile.opt.tower === 1) max = Math.min(max, 8); max -= duel ? 1.3 : 0.3;
    const idx = pick(n, max, o.indexOf(p), rv >= 0 ? o.indexOf(G.cars[rv]) : -1);
    let h = '<div class="hd"' + (document.body.classList.contains('touch') ? '' : ' data-cl="gap"') + '><span>' + (special(G) ? '' : T(COL_HD[cm])) + '</span><u data-cl="full" title="' + T('Classement complet (Tab)') + '">⤢</u></div>', prev = -1;
    for (const i of idx) { if (i > prev + 1) h += '<div class="gap"></div>'; h += row(G, o, i, M, cm, rv); if (o[i] === p) h += duel; prev = i; }
    if (el.classList.contains('nt') === M.tyres) el.classList.toggle('nt', !M.tyres);
    put(el, h);
  }

  /* ---------- fenêtre relative : ordre sur la piste ---------- */
  const relBuf = []; let relT = -1;
  function relative(G, el) {
    if (el._h && Math.abs(G.time - relT) < 0.25) return; relT = G.time;          // au plus 4 fois par seconde
    const p = G.player, L = Track.total, v = vRef(G); relBuf.length = 0;
    for (const c of G.order) if (c !== p && !c.gone && !c.absent && !c.finished) relBuf.push([c, Track.wrapDelta(c.pj.s, p.pj.s)]);
    const ahead = relBuf.filter((x) => x[1] >= 0).sort((a, b) => a[1] - b[1]).slice(0, 3).reverse();
    const behind = relBuf.filter((x) => x[1] < 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const line = ([c, d]) => {
      const lap = Math.round(((c.dist - p.dist) - d) / L), cls = lap > 0 ? ' up' : lap < 0 ? ' dn' : '';
      return '<div class="rl' + cls + '"><b>' + c.rank + '</b><span>' + angry(G, c) + esc(c.tag) + (c.pit ? ' <small>' + stand() + '</small>' : '') + '</span><em>' + fmtGap(d / v) + '</em></div>';          // B44
    };
    let h = ''; for (const x of ahead) h += line(x);
    h += '<div class="rl me"><b>' + p.rank + '</b><span>' + T('TOI') + '</span><em></em></div>';
    for (const x of behind) h += line(x);
    put(el, h);
  }

  /* ---------- classement plein écran ---------- */
  function fullHtml(G) {
    if (G.race.state === 'qualy' && G.qualy) {          // Tab en qualifications : le classement de la séance, pas celui d'une course qui n'a pas commencé
      const B = Qualy.board(G); if (!B) return '';
      let h = '<div class="sh"><b>' + esc(B.name) + '</b><span>' + esc(B.clock) + '</span></div><table><thead><tr>' + ['P', 'N°', 'Pilote', 'Meilleur tour', 'Écart', 'Gomme', 'État'].map((x, i) => '<th' + (i === 2 ? ' class="l"' : '') + '>' + T(x) + '</th>').join('') + '</tr></thead><tbody>';
      for (const r of B.rows) { const c = r.c, cp = Tyres.info(c.comp); h += '<tr class="' + (c === G.player ? 'me' : '') + (r.el ? ' ab' : '') + '"><td><b>' + r.pos + '</b></td><td><i style="background:' + hex6(c.color) + '"></i>' + c.num + '</td><td class="l">' + esc(c.name) + '</td><td>' + (isFinite(r.t) ? t3(r.t) : '—') + '</td><td>' + r.txt + '</td><td style="color:' + cp.col + '">' + letter(c) + ' ' + esc(T(cp.name)) + '</td><td>' + (r.el ? T('ÉLIMINÉ') : r.run ? T('EN TOUR') : r.pit ? T('AU STAND') : '') + '</td></tr>'; }
      return h + '</tbody></table><div class="sf">' + T('Tab ou L3 maintenu · G ou R3 : écart, intervalle, meilleur temps') + '</div>';
    }
    const o = G.order, p = G.player, R = G.race, M = marks(G, o), rv = G.mode === 'career' && G.career ? G.career.rival : -1, sp = special(G);
    const sb = [Infinity, Infinity, Infinity];
    for (const c of o) if (c.secBest) for (let k = 0; k < 3; k++) if (c.secBest[k] < sb[k]) sb[k] = c.secBest[k];
    const sec = (c, k) => { const t = c.secLast ? c.secLast[k] : NaN; if (!isFinite(t)) return '<td>—</td>'; return '<td class="' + (t <= sb[k] ? 'ob' : t <= c.secBest[k] ? 'pb' : 'sl') + '">' + dec(t, 3) + '</td>'; };          // B45          // lot D : plus lent en jaune
    let h = '<div class="sh"><b>' + T('CLASSEMENT') + '</b><span>' + T('Tour {a}/{b}', { a: Math.min(R.laps, Math.max(1, p.lapNo || 1)), b: R.laps }) + '</span></div><table><thead><tr>' +
      ['P', '±', 'N°', 'Pilote', 'Tours', sp ? '' : 'Écart', sp ? '' : 'Intervalle', 'Meilleur tour', 'Dernier tour', 'S1', 'S2', 'S3', 'Gomme', 'Arrêts', 'État'].map((x, i) => '<th' + (i === 3 ? ' class="l"' : '') + '>' + (x ? T(x) : '') + '</th>').join('') + '</tr></thead><tbody>';
    for (let i = 0; i < o.length; i++) {
      const c = o[i], [sc, st] = status(c, M.fl), dd = c.grid ? c.grid - c.rank : 0, cp = Tyres.info(c.comp);
      h += '<tr class="' + (c === p ? 'me' : '') + (sc === 'ab' ? ' ab' : '') + '"><td><b>' + c.rank + '</b></td>' +
        '<td class="' + (dd > 0 ? 'up' : dd < 0 ? 'dn' : '') + '">' + (dd > 0 ? '▲' + dd : dd < 0 ? '▼' + (-dd) : '') + '</td>' +
        '<td><i style="background:' + hex6(c.color) + '"></i>' + c.num + '</td>' +
        '<td class="l">' + (c.id === rv ? '★ ' : '') + esc(c.name) + (Meta.team(c.tm) ? ' <small class="tmn" style="color:' + Meta.team(c.tm).col + '">' + esc(T(Meta.team(c.tm).name)) + '</small>' : '') + temper(G, c) + '</td><td>' + lapsDone(G, c) + '</td>' +          // audit 8 (lot A3) : l'écurie
        '<td>' + G.gapText(c) + '</td><td>' + (sp ? '' : i === 0 ? '' : interval(G, o, i)) + '</td>' +
        '<td' + (c === M.fl ? ' class="ob"' : '') + '>' + t3(c.bestLap) + '</td><td>' + t3(c.lastLap) + '</td>' +
        sec(c, 0) + sec(c, 1) + sec(c, 2) +
        '<td style="color:' + cp.col + '">' + letter(c) + ' ' + esc(T(cp.name)) + ' <small>' + tyreAge(c) + '</small></td><td>' + (c.pitStops || 0) + '</td>' +
        '<td class="x ' + sc + '">' + (sc === 'fl' ? '' : st) + '</td></tr>';
    }
    return h + '</tbody></table><div class="sf">' + T('Tab ou L3 maintenu · G ou R3 : écart, intervalle, dernier tour, secteurs') + '</div>';
  }
  const inRace = (G) => { const R = G.race; return !!(G.player && R && R.state !== 'menu' && !G.paused && !(G.overlayOpen && G.overlayOpen())); };
  const wanted = (G) => (held || padHeld || pinned) && inRace(G);
  function setGap(G, v) {
    const o = G.profile.opt; o.twGap = v == null ? ((o.twGap | 0) + 1) % (noSec(G) ? 3 : 4) : v; G.towerT = 9; fullT = 9;
    if (G.toast) G.toast(G.race.state === 'qualy' ? T(['Classement : écart avec la pole', 'Classement : intervalle avec la voiture de devant', 'Classement : meilleur temps'][o.twGap % 3]) : T(['Classement : écart au leader', 'Classement : intervalle avec la voiture de devant', 'Classement : dernier tour', 'Classement : secteurs du tour'][o.twGap]), 1600);
    if (G.persist) G.persist();
  }
  /* appelé à chaque image par Game.updateHud : manette (L3 maintenu, R3), plein écran rafraîchi 4 fois par seconde */
  function tick(G, dt) {
    const g = typeof Input !== 'undefined' && Input.firstPad ? Input.firstPad() : null;
    if (g) {
      const b = (i) => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.5));
      const l3 = b(10); if (l3 && !padL3) l3T = 0;          // L3 : bref = écran multifonction (R2), maintenu 0,3 s = classement plein écran
      if (l3) { l3T += dt; padHeld = l3T >= 0.3; } else { if (padL3 && l3T < 0.3 && inRace(G) && typeof MFD !== 'undefined' && !(typeof Report !== 'undefined' && Report.open)) MFD.toggle(G); padHeld = false; } padL3 = l3;
      const r3 = b(11); if (r3 && !padR3 && inRace(G) && !special(G)) setGap(G); padR3 = r3;
    } else padHeld = false;
    const el = $('standings'); if (!el) return;
    const on = wanted(G);
    if (on !== el.classList.contains('on')) { el.classList.toggle('on', on); fullT = 9; }
    if (!on) { if (!inRace(G)) pinned = false; return; }
    fullT += dt; if (fullT >= 0.25) { fullT = 0; put(el, fullHtml(G)); }
  }

  /* ---------- encart des chronos (audit 8, lot D) ---------- */
  /* meilleur temps de la course dans chaque secteur (violet) et son auteur, meilleur tour, tour idéal (somme des meilleurs secteurs), ton tour idéal.
     Affiché dès le premier secteur chronométré ; pas en qualifications (le bandeau du haut s'en charge), ni en derby ou en drift */
  const chronoOn = (G) => { const R = G.race; return !!(G.profile.opt.chrono && G.player && (R.state === 'green' || R.state === 'finished') && !G.qualy && !noSec(G) && R.sb && R.sb[0]); };
  function who(G, c) { return c === G.player ? '<span class="me">' + T('TOI') + '</span>' : '<span>' + esc(c.tag) + '</span>'; }
  function chrono(G) {
    const el = $('chrono'); if (!el) return;
    const on = chronoOn(G); el.style.display = on ? 'block' : 'none'; if (!on) return;
    const R = G.race, sb = R.sb, p = G.player, me = p.secBest || [];
    let h = '<div class="ch">' + T('MEILLEURS SECTEURS') + '</div>', ideal = 0;
    for (let k = 0; k < 3; k++) {
      const b = sb[k]; ideal = b && ideal >= 0 ? ideal + b.t : -1;
      h += '<div class="cr"><u>S' + (k + 1) + '</u><em class="ob">' + (b ? t3(b.t) : '—') + '</em>' + (b ? who(G, b.c) : '<span></span>') + '</div>';
    }
    const fl = R.fl, mi = isFinite(me[0]) && isFinite(me[1]) && isFinite(me[2]) ? me[0] + me[1] + me[2] : 0;
    h += '<div class="cr fl"><u>' + T('TOUR') + '</u><em class="ob">' + (fl ? t3(fl.t) : '—') + '</em>' + (fl ? who(G, fl.c) : '<span></span>') + '</div>';
    if (ideal > 0) h += '<div class="cr id"><u>' + T('IDÉAL') + '</u><em>' + t3(ideal) + '</em><span></span></div>';
    if (mi > 0) h += '<div class="cr id"><u>' + T('TON IDÉAL') + '</u><em>' + t3(mi) + '</em><span>' + (ideal > 0 ? '+' + dec(mi - ideal, 3) : '') + '</span></div>';          // B45
    put(el, h);
  }
  /* tes secteurs sous ton chrono : ceux du tour en cours en couleur (violet, vert, jaune), le secteur en cours souligné,
     ceux qui restent avec le temps du tour d'avant, grisés ; 4 s après la ligne, le tour qui vient de finir reste affiché en entier */
  function chips(G) {
    const el = $('lapSec'); if (!el) return;
    const R = G.race, p = G.player, on = !!(p && p.secLast && (R.state === 'green' || R.state === 'finished') && !G.qualy && !noSec(G) && G.curDisc);
    if (el._on !== on) { el._on = on; el.style.display = on ? '' : 'none'; } if (!on) return;
    const L = Track.total, fin = !!p.finished && isFinite(p.finishDist);          // arrivée : le dernier tour reste affiché en couleur
    const lap = fin ? Math.round(p.finishDist / L) - 1 : Math.floor(p.dist / L), cur = fin ? 3 : ((Math.floor(p.dist * 3 / L) % 3) + 3) % 3, fresh = !fin && cur === 0 && G.time - p.lapStart < 4;
    for (let k = 0; k < 3; k++) {
      const i = el.children[k], n = p.secLap ? p.secLap[k] : -1, v = p.secLast[k], show = isFinite(v) && n >= 0;
      const thisLap = n === lap || (fresh && n === lap - 1), cls = !show ? (k === cur && R.state === 'green' && p.dist > 0 ? 'run' : '') : thisLap ? p.secCls[k] : (k === cur && R.state === 'green' ? 'run od' : 'od');
      const txt = show ? dec(v, 3) : 'S' + (k + 1);          // B45
      if (i._t !== txt) { i._t = txt; i.textContent = txt; } if (i._c !== cls) { i._c = cls; i.className = cls; }
    }
  }

  /* ---------- clavier, souris ---------- */
  const typing = (e) => e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !e.altKey && !e.ctrlKey && !e.metaKey && inRace(Game) && !typing(e)) { e.preventDefault(); held = true; return; }
    if (e.code === 'KeyG' && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey && !typing(e) && inRace(Game) && !special(Game)) setGap(Game);
  }, true);
  window.addEventListener('keyup', (e) => { if (e.key === 'Tab') held = false; }, true);
  window.addEventListener('blur', () => { held = false; });
  window.addEventListener('resize', () => { fitDirty = true; });
  document.addEventListener('pointerdown', (e) => {
    const t = e.target && e.target.closest ? e.target.closest('[data-cl]') : null; if (!t || !inRace(Game)) return;
    e.preventDefault(); e.stopPropagation();
    if (t.dataset.cl === 'full') pinned = !pinned; else if (!special(Game)) setGap(Game);
  }, true);
  document.addEventListener('pointerdown', (e) => { if (pinned && e.target && e.target.closest && e.target.closest('#standings')) pinned = false; });

  return { tower, relative, tick, pick, interval, chrono, chips, refit: () => { fitDirty = true; }, get full() { return wanted(Game); } };
})();

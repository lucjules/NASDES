'use strict';
/* =====================================================================
   R11 · GARAGE ET PERSONNALISATION
   ---------------------------------------------------------------------
   - Garage 3D : le panneau « Personnaliser » s'ouvre devant le box de l'accueil (Showroom, 15zl-accueil.js) ; ta voiture y tourne,
     on la fait pivoter (glisser, molette, boutons ⟲ ⟳ au clavier et à la manette) et on s'approche du casque ou d'une jante.
   - Collection : tout ce qui se gagne en carrière (victoires, titres, défis, licences) et ce qu'il reste à gagner ; rien ne s'achète,
     ni avec l'argent du jeu ni avec de l'argent réel.
   - Règlement en course (Garage.rules, appelé par Game.applyPaint) : sous contrat, la voiture prend la couleur de l'écurie ;
     un numéro peu lisible sur sa carrosserie reçoit un contour épais. Dans le garage, on voit sa propre livrée et ces deux notes.
   - Une livrée ne change jamais les performances : elle ne touche qu'à la géométrie affichée et aux couleurs (banc garage.js).
   ===================================================================== */
const Garage = (() => {
  const FIELD = { c: 'Peinture', a: 'Accent', pat: 'Motif', bc: 'Couleurs libres', ac: 'Couleurs libres', font: 'Police', wing: 'Aileron', hpat: 'Décor du casque', rimSt: 'Modèle de jantes', gst: 'Gants', kit: 'Kit de carrosserie', smk: 'Fumée des pneus' };
  const achName = (id) => { if (/^(kit_ep|niv)_/.test(id)) return needText(id); if (id.startsWith('kit_')) return T('à acheter en carrière (Mon argent)'); const a = typeof ACH !== 'undefined' ? ACH.find((q) => q.id === id) : null; return a ? T(a.name) : id; };          // déjà traduit
  const fieldName = (k) => FIELD[k] || k;
  /* ---------- collection ---------- */
  function collection(meta) {
    const ok = (nd) => liveryOk(meta, nd), it = (name, need, sw) => ({ name, need, ok: !need || ok(need), sw });
    return [
      { id: 'paint', name: 'Peintures', items: PAINTS.map((p, i) => it(T('Peinture') + ' ' + (i + 1), p.need, hex6(p.c))) },
      { id: 'pat', name: 'Motifs', items: LIVERY.PATTERNS.map((p) => it(p.name, p.need)) },
      { id: 'font', name: 'Polices du numéro', items: LIVERY.FONTS.map((f) => it(f.name, f.need)) },
      { id: 'wing', name: 'Ailerons', items: LIVERY.WINGS.map((w) => it(w.name, w.need)) },
      { id: 'hpat', name: 'Casques', items: CUSTOM.HPAT.map((n, i) => it(n, CUSTOM.NEED.hpat[i])) },
      { id: 'rimSt', name: 'Jantes', items: CUSTOM.RIMST.map((n, i) => it(n, CUSTOM.NEED.rimSt[i])) },
      { id: 'gst', name: 'Gants', items: CUSTOM.GST.map((n, i) => it(n, CUSTOM.NEED.gst[i])) },
      { id: 'kit', name: 'Kits de carrosserie', items: CUSTOM.KIT.map((n, i) => it(n, CUSTOM.NEED.kit[i])) },
      { id: 'smk', name: 'Fumées', items: CUSTOM.SMK.map((q, i) => it(q[0], CUSTOM.NEED.smk[i])) }
    ];
  }
  function card(G) {
    const m = G.root.meta, C = collection(m), all = C.reduce((a, g) => a + g.items.length, 0), got = C.reduce((a, g) => a + g.items.filter((x) => x.ok).length, 0);
    let h = '<div class="pcard coll" data-gs="coll"><h3>' + T('COLLECTION') + ' · ' + got + '/' + all + '</h3><div class="collbar"><i style="width:' + Math.round(got / all * 100) + '%"></i></div>';
    for (const g of C) {
      const n = g.items.filter((x) => x.ok).length, lock = g.items.filter((x) => !x.ok);
      h += '<div class="collrow"><b>' + T(g.name) + '</b><em>' + n + '/' + g.items.length + '</em>' + (lock.length ? '<span>' + lock.map((x) => '🔒 ' + escH(T(x.name)) + ' <small>' + escH(achName(x.need)) + '</small>').join(' · ') + '</span>' : '<span class="all">' + T('tout gagné') + '</span>') + '</div>';
    }
    h += '<div class="note">' + T('Presque tout se gagne en course : victoires, titres, défis et licences. Seuls quatre casques s\'achètent, avec l\'argent d\'une carrière. Aucune livrée ne change les performances.') + '</div></div>';
    const R = rules(G, null, null, null, true);
    if (R.notes.length) h += '<div class="pcard rules" data-gs="color num coll"><h3>' + T('RÈGLEMENT EN COURSE') + '</h3>' + R.notes.map((x) => '<div class="note">' + x + '</div>').join('') + '</div>';
    return h;
  }
  /* ---------- règlement de la série ---------- */
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c >> 16 & 255) + 0.7152 * f(c >> 8 & 255) + 0.0722 * f(c & 255); };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hexN = (s) => parseInt(String(s).replace('#', ''), 16) || 0;
  /* lv : livrée construite (modifiée sur place pour la course) ; preview : seulement les notes, rien n'est changé */
  function rules(G, lv, body, acc, preview) {
    const m = G.root && G.root.meta, P = m && m.paint, notes = [];
    if (!P) return { body, acc, notes };
    if (body == null) body = P.bc >= 0 ? P.bc : PAINTS[P.c].c; if (acc == null) acc = P.ac >= 0 ? P.ac : ACCENTS[P.a];
    const garage = preview || (G.panelOpen && G.panelKind === 'paint');
    /* couleurs de l'écurie, en carrière et sous contrat */
    const cr = G.mode === 'career' && G.career && G.career.started ? G.career : null, own = cr && Patron.on(cr), qt = !cr && G.quickTeam ? G.quickTeam() : -1, team = cr && cr.contractLeft > 0 && typeof TEAMS !== 'undefined' ? TEAMS[cr.team] : qt >= 0 ? Meta.team(qt) : null;          // audit 8 (lot G) : ou l'écurie choisie en course rapide
    let b2 = body, a2 = acc;
    if (team) { [b2, a2] = Ecuries.pair(team); notes.push(own ? T('Pilote-patron : en course, tes deux voitures portent les couleurs de {t}, réglées dans la page Écurie et argent (ton motif, ton numéro et ton casque restent).', { t: T(team.name) }) : qt >= 0 ? T('Course rapide pour {t} : ta voiture prend les couleurs de l\'écurie (ton motif, ton numéro et ton casque restent).', { t: T(team.name) }) : T('Sous contrat avec {t} : en course, ta voiture prend les couleurs de l\'écurie, les mêmes que ton coéquipier (ton motif, ton numéro et ton casque restent).', { t: T(team.name) })); }          // audit 8 (lot A3) : livrée commune aux deux voitures
    /* numéro lisible : contraste avec la carrosserie et l'accent (le numéro peut être posé sur l'un ou l'autre) */
    const ncol = LIVERY.NUMCOL[P.ncol] != null ? LIVERY.NUMCOL[P.ncol] : 0xffffff, cmin = Math.min(contrast(ncol, b2), contrast(ncol, a2)), nout = P.nout | 0;
    const weak = cmin < 2 && nout !== 1;
    if (weak) notes.push(T('Numéro peu lisible sur ces couleurs : en course, le règlement lui impose un contour épais.'));
    if (garage || !lv) return { body, acc, notes, team: !!team, weak };
    if (team) { body = b2; acc = a2; }
    if (weak) lv.nout = 1;
    return { body, acc, notes, team: !!team, weak };
  }
  /* ---------- garage 3D : vue et commandes ---------- */
  const V = { yaw: 0, pitch: 0.18, zoom: 1, view: 'all', touched: -99, drag: null, kind: null, show: '' };          // kind : silhouette montrée (null : celle de la catégorie en cours)
  const VIEWS = { all: { y: 0.7, d: 1, h: 0.2, tz: 0 }, helmet: { y: 1.05, d: 0.5, h: 0.12, tz: -0.04 }, wheel: { y: 0.35, d: 0.42, h: 0.02, tz: 0.27 } };          // tz : cible le long de la voiture (fraction de sa diagonale ; roue avant)
  function on(G) { return !!(G.panelOpen && G.panelKind === 'paint'); }
  function turn(d) { V.yaw += d; V.touched = performance.now(); }
  function view(v) { V.view = VIEWS[v] ? v : 'all'; V.zoom = 1; V.touched = performance.now(); V.yaw = v === 'wheel' ? Math.PI / 2 - 0.25 : v === 'helmet' ? 0.7 : 0.6; V.pitch = v === 'helmet' ? 0.35 : 0.18; }          // trois quarts avant
  /* caméra du box quand le garage est ouvert (Showroom.render) */
  function camera(cam, L, size, dt, reduce) {
    const now = performance.now(); if (now - V.touched > 4000 && !reduce && V.view === 'all') V.yaw += dt * 0.15;
    const W = VIEWS[V.view], asp = size.x / Math.max(1, size.y), wide = asp >= 1.2, r = (L * 1.6 + 2.6) * W.d * V.zoom;
    cam.aspect = asp; cam.fov = wide ? 32 : 44;
    const tz = W.tz * L;
    cam.position.set(Math.sin(V.yaw) * r * Math.cos(V.pitch), W.y + 0.6 + L * W.h + Math.sin(V.pitch) * r * 0.5, tz + Math.cos(V.yaw) * r * Math.cos(V.pitch));
    cam.lookAt(0, W.y, tz);
    if (wide) cam.setViewOffset(size.x, size.y, -size.x * 0.21, size.y * 0.04, size.x, size.y); else cam.setViewOffset(size.x, size.y, 0, size.y * 0.24, size.x, size.y);          // la voiture à droite du panneau (en haut sur téléphone)
    cam.updateProjectionMatrix();
  }
  /* ---------- onglets : une carte porte dans data-gs le ou les onglets où elle se montre ---------- */
  const TABS = [['mine', 'Mes voitures'], ['car', 'Modèles'], ['color', 'Couleurs'], ['num', 'Numéro'], ['stick', 'Autocollants'], ['parts', 'Pièces'], ['pilot', 'Pilote'], ['save', 'Mes livrées'], ['coll', 'Collection']];
  let cur = 'mine';
  function tabs() {
    $('pnTabs').innerHTML = TABS.map(([id, t]) => '<div class="qtab' + (id === cur ? ' on' : '') + '" data-pn="g3.tab:' + id + '" role="tab" aria-selected="' + (id === cur) + '">' + T(t) + '</div>').join('');
    { const t = $('pnTabs'), e = t.querySelector('.on'); if (t.scrollWidth > t.clientWidth) t.scrollLeft = e.offsetLeft - t.offsetLeft - (t.clientWidth - e.offsetWidth) / 2; }          // sur téléphone, les onglets défilent : celui choisi reste en vue
    for (const e of document.querySelectorAll('#panel .pcard[data-gs]')) e.hidden = !e.dataset.gs.split(' ').includes(cur);
  }
  /* ouverture : la voiture entière ; la barre des menus, sauf depuis un salon ou après une course (on y revient par RETOUR) */
  function open(G) {
    cur = 'mine'; V.kind = null; V.show = ''; G.funSee = ''; view('all');
    if (G.barAt && !NetRoom.on) { G.barBack = G.barAt; G.menuBar('panel', 'tGar'); }
  }
  /* silhouette de la voiture montrée au garage */
  function kind(G) { return V.kind || (DISC[(CAT[G.custCat()] || CAT.stock).disc] || DISC.stock).body || 'stock'; }
  /* onglet Voiture : ta voiture dans chaque catégorie qui en a plusieurs, à l'époque en cours (05s-modeles.js) */
  function cars(G) {
    const k = kind(G);
    return Object.keys(MODELES).sort((a, b) => (b === k) - (a === k)).map((b) => {
      const L = Modeles.options(G, b), me = L.find((o) => o.on) || L[0], D = DISCIPLINES.find((d) => d.body === b);
      return '<div class="pcard" data-gs="car"><h3>' + escH(T(D.name).toUpperCase()) + '</h3><div class="chips">' + L.filter((o) => !o.lock).map((o) => '<div class="chip' + (o.on ? ' on' : '') + '" data-pn="g3.car:' + b + '=' + o.i + '" role="button">' + escH(o.m.name) + '</div>').join('') + '</div><div class="note">' + Fiche.chips(me.m, D.id) + ' ' + escH(T(me.m.desc)) + '</div>' + L.filter((o) => o.lock).map((o) => '<div class="note">' + '🔒' + ' ' + escH(T('Voiture secrète')) + ' : ' + escH(T(o.m.secret.hint)) + '</div>').join('') + '</div>';
    }).join('') + '<div class="pcard" data-gs="car"><div class="note">' + T('Chaque voiture a un point fort et un point faible, qui se compensent sur un tour : choisis selon tes goûts et le circuit. Quand tu cours pour une écurie, tu conduis la sienne.') + '</div></div>';
  }
  function bar() {
    const b = (pn, t, al) => '<div class="chip' + (al ? ' on' : '') + '" data-pn="' + pn + '" role="button">' + t + '</div>';
    return '<div class="pcard g3"><div class="chips">' + b('g3.turn:-1', '⟲', false) + b('g3.turn:1', '⟳', false) + b('g3.view:all', T('Ensemble'), V.view === 'all') + b('g3.view:helmet', T('Casque'), V.view === 'helmet') + b('g3.view:wheel', T('Jante'), V.view === 'wheel') + '</div></div>';
  }
  function act(G, a) {
    const i = a.indexOf(':'), op = a.slice(3, i), v = a.slice(i + 1);
    if (op === 'face') { G.visageGo(); return; } if (op === 'turn') turn(+v * 0.5); else if (op === 'view') { view(v); G.renderPanel(); } else if (['see', 'drive', 'fun', 'wear', 'buy', 'edbuy'].includes(op)) MesVoitures.act(G, op, v);
    else if (op === 'car') { const [b, j] = v.split('='); if (!MODELES[b]) return; V.kind = b; V.show = ''; Modeles.pick(G, b, +j); G.applyPaint(); G.persist(); G.renderPanel(); }
    else if (op === 'tab') { cur = v; if (v !== 'mine') V.show = ''; view(v === 'pilot' ? 'helmet' : 'all'); G.renderPanel(); $('panel').querySelector('.cols').scrollTop = 0; }
  }
  function init(G) {
    const pn = $('panel'); if (!pn) return;
    pn.addEventListener('pointerdown', (e) => { if (!on(G) || (e.target.closest && e.target.closest('.box,#mbar'))) return; V.drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; try { pn.setPointerCapture(e.pointerId); } catch (er) {} });
    pn.addEventListener('pointermove', (e) => { const d = V.drag; if (!d || d.id !== e.pointerId) return; V.yaw -= (e.clientX - d.x) * 0.008; V.pitch = clamp(V.pitch + (e.clientY - d.y) * 0.004, -0.1, 0.9); d.x = e.clientX; d.y = e.clientY; V.touched = performance.now(); });
    const up = (e) => { if (V.drag && V.drag.id === e.pointerId) V.drag = null; };
    pn.addEventListener('pointerup', up); pn.addEventListener('pointercancel', up);
    pn.addEventListener('wheel', (e) => { if (!on(G) || (e.target.closest && e.target.closest('.box,#mbar'))) return; e.preventDefault(); V.zoom = clamp(V.zoom * (e.deltaY > 0 ? 1.1 : 0.9), 0.55, 1.6); V.touched = performance.now(); }, { passive: false });
  }
  return { collection, card, cars, kind, rules, contrast, achName, fieldName, camera, bar, act, init, on, open, tabs, view, turn, get V() { return V; } };
})();

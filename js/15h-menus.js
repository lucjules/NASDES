'use strict';
/* =====================================================================
   9j. MENUS OVALIA 2 : accueil et barre des menus, liste des carrières,
   réglages rangés en 5 groupes, options de course, vignettes (circuits dessinés d'après leur géométrie,
   voiture du joueur rendue en 3D). Sauvegarde : un seul joueur, plusieurs carrières (js/12-save.js).
   ===================================================================== */
/* crédits (Réglages → Partie) : la licence CC BY 3.0 des pictogrammes game-icons demande de citer leurs auteurs */
const CREDITS = [
  ['three.js', 'moteur 3D', 'MIT · © 2010-2025 three.js authors · threejs.org'],
  ['Tabler Icons', 'icônes des menus', 'MIT · © Paweł Kuna · tabler.io/icons'],
  ['game-icons.net', 'logos des catégories et emblème', 'CC BY 3.0 · Lorc, Delapouite et contributeurs · game-icons.net'],
  ['Barlow', 'polices de caractères', 'SIL Open Font License 1.1 · © Jeremy Tribby'],
  ['MakeHuman', 'corps, peaux et cheveux des personnages', 'CC0 (domaine public) · données ara3d-data 1.4.0'],
  ['Supertonic (Supertone)', 'voix enregistrées de l\'ingénieur et des commentateurs', 'code MIT, modèle OpenRAIL · seuls les enregistrements sont dans le jeu · conditions d\'usage des enregistrements à vérifier avant publication'],
  ['meshoptimizer', 'fabrication des personnages (pas dans le jeu livré)', 'MIT'],
  ['OVALIA', 'code du jeu', 'MIT · voir LICENSE et CREDITS.md dans le dépôt'],
];

/* ---------- vignettes des circuits : le tracé réel, calculé une fois au chargement ---------- */
const TRACK_SVG = (() => {
  const out = {};
  try {
    for (const id of Object.keys(TRACKS)) {
      const P = Track.sketch(TRACKS[id], 180);
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const rot = z1 - z0 > x1 - x0, w = rot ? z1 - z0 : x1 - x0, h = rot ? x1 - x0 : z1 - z0, k = Math.min(140 / w, 80 / h);
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      out[id] = 'M' + P.map(([x, z]) => { const u = rot ? z - cz : x - cx, v = rot ? x - cx : z - cz; return (80 + u * k).toFixed(1) + ' ' + (50 + v * k).toFixed(1); }).join('L') + 'Z';
    }
  } catch (e) { /* vignette absente : on affichera un ovale générique */ }
  return out;
})();
/* une version d'un circuit (05se-versions.js) garde le dessin de l'original ; retourné si elle est en miroir (à l'envers, le dessin ne change pas) */
/* grand dessin : une flèche au départ donne le sens (05se-versions.js) ; en miroir, tout le dessin est retourné */
function fleche(p, rev) {
  const q = (p.match(/-?\d+(\.\d+)?/g) || []).map(Number), [x, y] = q; let i = 2; while (i + 1 < q.length && Math.hypot(q[i] - x, q[i + 1] - y) < 6) i += 2; if (!(i + 1 < q.length)) return '';
  const l = Math.hypot(q[i] - x, q[i + 1] - y) * (rev ? -1 : 1), a = (q[i] - x) / l, b = (q[i + 1] - y) / l, r = (n) => n.toFixed(1); return '<path class="fl" d="M' + r(x + a * 11) + ' ' + r(y + b * 11) + 'L' + r(x - a * 7 - b * 10) + ' ' + r(y - b * 7 + a * 10) + 'L' + r(x - a * 7 + b * 10) + ' ' + r(y - b * 7 - a * 10) + 'Z"/>';
}
const trackSvg = (id, cls) => {
  const d0 = TRACKS[id], tr = d0 && d0.trace ? Versions.base(id) + '_' + d0.trace : ''; if (tr && !TRACK_SVG[tr]) TRACK_SVG[tr] = CE.thumb(TRACKS[tr].segs);
  const p = TRACK_SVG[id] || TRACK_SVG[tr] || TRACK_SVG[Versions.base(id)] || 'M50 22H110A28 28 0 0 1 110 78H50A28 28 0 0 1 50 22Z', d = '<path d="' + p + '"/>' + (/\bbig\b/.test(cls || '') && TRACK_SVG[Versions.base(id)] ? fleche(p, /_inv/.test(id)) : '');
  return '<svg class="' + (cls || 'trk') + '" viewBox="0 0 160 100" aria-hidden="true">' + (/_(inv)?mir$/.test(id) ? '<g transform="translate(160,0) scale(-1,1)">' + d + '</g>' : d) + '</svg>';
};
const ICON = {
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
};
const escH = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));

/* ---------- vignette 3D de la voiture du joueur (rendue hors écran, mise en cache) ---------- */
const Thumb = (() => {
  const cache = {}, W = 520, H = 230; let sc = null, cam = null, rt = null;
  /* copie de la voiture au repos, à dessiner hors de la course (ici, et vue de dessus pour le schéma : 15zzm-schema.js) */
  function bare(p) {
    const g = p.group.clone(true); g.visible = true; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } if (o === p.brakeMesh) o.visible = false; });
    { const sk = []; g.traverse((o) => { if (o.isSkinnedMesh) sk.push(o); }); for (const s of sk) { s.visible = false; const n = s.geometry.attributes.position.count; g.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !o.visible && o.geometry.attributes.position && o.geometry.attributes.position.count === n) o.visible = true; }); } }          // R11 : carrosserie à squelette (WheelRig) : ses os restent sur la voiture de course, on montre la carrosserie simple
    if (g.children[0]) g.children[0].rotation.set(0, 0, 0);
    return g;
  }
  function car(G) {
    const p = G.player; if (!p || !G.renderer || GLGuard.lost) return '';          // refonte R15 : contexte WebGL perdu, la vignette serait vide (et gardée)
    const sig = (p._paintSig || '') + '|' + (p.kind || 'stock');
    if (cache[sig]) return cache[sig];
    try {
      const R = G.renderer;
      if (!sc) {
        sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xe8efff, 0x2a2f38, 1.0 * LUX));
        const d = new THREE.DirectionalLight(0xffffff, 0.85 * LUX); d.position.set(-6, 9, 7); sc.add(d);
        cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 200); rt = new THREE.WebGLRenderTarget(W, H, { colorSpace: THREE.SRGBColorSpace });
      }
      const g = bare(p);
      sc.add(g); g.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), L = box.getSize(new THREE.Vector3()).length();
      cam.position.set(c.x + L * 1.02, c.y + L * 0.4, c.z + L * 0.86); cam.lookAt(c.x, c.y - L * 0.03, c.z); cam.updateProjectionMatrix();
      const prev = R.getClearColor(new THREE.Color()), prevA = R.getClearAlpha(), prevSh = R.shadowMap.enabled;
      R.shadowMap.enabled = false; R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(sc, cam);
      const buf = new Uint8Array(W * H * 4); R.readRenderTargetPixels(rt, 0, 0, W, H, buf);
      R.setRenderTarget(null); R.setClearColor(prev, prevA); R.shadowMap.enabled = prevSh; sc.remove(g);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'), img = cx.createImageData(W, H);
      for (let y = 0; y < H; y++) img.data.set(buf.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);      // la lecture GPU est à l'envers
      cx.putImageData(img, 0, 0);
      { let seen = 0; for (let i = 3; i < buf.length && seen < 400; i += 4) if (buf[i] > 20) seen++; if (seen < 400) return ''; }          // image vide : on ne la garde pas, la page suivante la refera
      return (cache[sig] = cv.toDataURL('image/png'));
    } catch (e) { return ''; }
  }
  return { car, bare };
})();
const carArt = (G) => { const u = Thumb.car(G); return u ? '<img class="carimg" src="' + u + '" alt="">' : ''; };

/* ---------- réglages : 7 pages. En haut de chaque page, les choix que presque tout le monde regarde ; le reste est replié par thème (SET_FOLDS) ---------- */
const SET_GROUPS = [
  { id: 'game', name: 'Partie', desc: 'Langue, aide, sauvegarde' },
  { id: 'drive', name: 'Pilotage', desc: 'Aides, boîte, caméra, flashbacks' },
  { id: 'ctrl', name: 'Commandes', desc: 'Touches, manette, volant, tactile' },
  { id: 'race', name: 'Course', desc: 'Départ, règles, DRS, adversaires' },
  { id: 'hud', name: 'Affichage', desc: 'Écran de course, texte, couleurs' },
  { id: 'gfx', name: 'Graphismes', desc: 'Qualité, fluidité, photo' },
  { id: 'snd', name: 'Son', desc: 'Volumes, musique, voix' },
  { id: 'online', name: 'En ligne', desc: 'Discussion, invisible, bloqués' },
  { id: 'acc', name: 'Accessibilité', desc: 'Texte, couleurs, mouvements, une main' }
];
/* thèmes repliés de chaque page : [liste de SET_REGROUP, titre, ce qu'on y trouve] */
const SET_FOLDS = {
  game: [['adv', 'Copie hors ligne, crédits, remise à zéro', 'Voix, mises à jour, journal technique, tout effacer']],
  drive: [['drive3', 'Aides une par une', 'Freinage, ABS, antipatinage, stabilité, gaz automatique'], ['drive2', 'Stands et départ', 'Mini-jeu, embrayage, voiture de sécurité']],
  ctrl: [['vib', 'Vibrations', 'Chocs, vibreurs, sauts, rapports, alertes']],
  race: [['start', 'Départ et qualifications', 'Procédure de départ, essais, relais'], ['rules', 'Direction de course', 'Drapeau rouge, limites de piste'], ['drs', 'DRS et puissance', 'À la touche ou automatique, push-to-pass'], ['carr', 'Carrière', 'Ordres d\'équipe, lest, grille inversée, interviews']],
  hud: [['hudc', 'Classement et écarts', 'Tour de classement, écarts, secteurs, delta'], ['hudv', 'Ma voiture', 'Pneus, schéma des dégâts, observateur'], ['tv', 'Retransmission télé', 'Avant-course, bandeaux, ralentis']],
  gfx: [['gfx2', 'Fluidité et batterie', 'Images par seconde, distance, test'], ['post', 'Effets d\'image', 'Vitesse, flou, halo, couleurs']],
  snd: [['voix', 'Radio et commentateurs', 'Ingénieur, bavardage, voix'], ['mus', 'Musique', 'Station, course, menus']]
};
const SET_REGROUP = {
  game: ['lang', 'units'],
  start: ['startLock', 'formation', 'qualyFmt', 'qdur', 'practice', 'feAtk', 'relay'],
  rules: ['vif', 'redflag', 'limits'],
  drs: ['drs', 'p2p'],
  foes: ['chaos', 'aiAdapt', 'coach'],
  carr: ['teamOrders', 'ballast', 'revgrid', 'press'],
  race: ['skill', 'phys', 'weather', 'disc', 'track', 'laps', 'qualy', 'stages', 'dmg'],          // choisis en course rapide et en carrière : pas ici
  drive: ['assist', 'rline', 'gearbox', 'cam', 'flash', 'hint'],          // six réglages au plus par page : le reste va dans un thème replié
  drive3: ['brakeA', 'abs', 'tc', 'esp', 'autogas', 'mirror'],
  drive2: ['pitmode', 'pitgame', 'clutch', 'scHold'],
  gfx: ['quality'],
  gfx2: ['fpsCap', 'draw', 'battery', 'showFps'],
  post: ['sfx', 'fxBlur', 'fxDof', 'fxVig', 'fxGrade', 'fxBloom'],
  snd: ['vol', 'veng', 'vfx', 'vvent', 'vmus', 'vvoice'],
  voix: ['radio', 'chat', 'cast', 'vrate'],
  mus: ['station', 'racemusic', 'music'],
  acc: ['txt', 'cb', 'motion', 'onehand'],
  dur: ['laps'],
  hud: ['hud', 'msgs', 'map', 'ckhud'],
  hudc: ['tower', 'twGap', 'chrono', 'relative', 'delta'],
  hudv: ['tyres', 'carmap', 'spot'],
  tv: ['prep', 'tvintro', 'tvgfx', 'irep'],
  ctrl: [],
  ffb: ['ffb', 'ffbv', 'ffbi'],          // dans la page des commandes, sous MANETTE / VOLANT (08b-volant.js)
  vib: ['vib', 'vibHit', 'vibKerb', 'vibLand', 'vibGear', 'vibAlert']
};
for (const g in SET_REGROUP) for (const k of SET_REGROUP[g]) { const S = SETTINGS.find((x) => x.key === k); if (S) S.g = g; }

Object.assign(Game, {
  setGroup: 'game', setFold: '',          // setFold : le thème déplié
  /* ---------- accueil ---------- */
  /* Accueil : ta voiture en grand dans son garage (Showroom, 15zl-accueil.js), la prochaine course de ta carrière, un gros bouton
     pour y aller, et la barre des menus en bas. */
  showTitleInfo() {
    const list = Save.careers(), c = list[0], C = CFG.career;
    $('tStory').hidden = !c;
    if (c) {
      const who = '#' + (c.driver && c.driver.num != null ? c.driver.num : 24) + ' ' + (c.driver && c.driver.name ? c.driver.name : T('Toi')), k = T((CAT[c.cat] || CAT.stock).name), dv = Career.divOf(c.cat, c.div);
      let rank = ''; try { if (c.round > 0) rank = ord(Career.rankOf(c, 0)); } catch (e) {}
      let nx = ''; try { if (!c.summary) nx = T(Career.venue(c).name); } catch (e) {}
      $('tContK').textContent = T('CONTINUER'); $('tContName').textContent = nx || T('Saison {s}', { s: c.season });
      $('tContSub').textContent = who + ' · ' + k + ' · ' + (c.summary ? T('Saison {s} · bilan de la saison', { s: c.season }) : T('Saison {s} · {d} · manche {a}/{b}', { s: c.season, d: T(dv.name), a: Math.min(c.round + 1, Career.races(c)), b: Career.races(c) }) + (rank ? ' · ' + T('{r} au championnat', { r: rank }) : ''));
      $('tCont').setAttribute('aria-label', T('Continuer') + ' : ' + who);
      $('tStorySub').textContent = list.length > 1 ? T('{n} carrières en cours', { n: list.length }) : T('1 carrière en cours');
    } else {
      $('tContK').textContent = T('NOUVELLE CARRIÈRE'); $('tContName').textContent = T('Du kart au sommet'); $('tContSub').textContent = T('Crée ton écurie : ton kart, ton moteur, tes couleurs');
      $('tCont').setAttribute('aria-label', T('Nouvelle carrière')); $('tStorySub').textContent = '';
    }
  },
  /* la barre des menus passe d'un écran à l'autre (un seul élément, posé en bas de l'écran ouvert) */
  menuBar(host, on) { const b = $('mbar'); this.barAt = [host, on]; if (b.parentElement !== $(host)) $(host).appendChild(b); this.barOn(on); },
  barOn(on) {
    const b = $('mbar'); if (this.barAt) this.barAt[1] = on;
    for (const e of b.children) { e.classList.toggle('on', e.id === on); if (e.id === on) e.setAttribute('aria-current', 'page'); else e.removeAttribute('aria-current'); }
  },
  menuGo(id) {
    if (this.settingsOpen) { if (id === 'tSettings') return; this.closeSettings(); if (id === this.barAt[1]) return; }          // l'écran d'où l'on vient est resté dessous
    if (Garage.on(this)) { if (id === 'tGar') return; this.closePanel(); if (id === this.barAt[1]) return; }
    const quick = this.quickOpen, multi = this.m2Open;          // la carrière a son propre menu (15j-career3.js) : cette barre n'y est pas
    if (id === 'tSettings') { this.showSettings(); return; }
    if (id === 'tGar') { if (quick) this.quickAct('paint'); else if (multi) { this.hideM2(); this.openPanel('paint', () => this.showM2('multi')); } else this.openPanel('paint'); return; }
    if (id === 'tMulti' && multi) return;
    if (id === 'tHome' && !quick && !multi) return;          // on y est déjà
    if (quick && (id === 'tQuick' || id === 'tFun')) { this._qDoor = id === 'tFun' ? 'fun' : ''; this.quickAct(id === 'tFun' ? 'view:fun' : 'view:envie'); return; }
    this.hub = null; if (multi) this.hideM2();
    if (id === 'tHome') { this.hideQuick(); this.showTitle(); }
    else if (id === 'tQuick') this.showQuick();
    else if (id === 'tFun') this.showQuick('', 'fun');
    else if (id === 'tMulti') { this.hub = 'multi'; this.showM2('multi'); }
  },
  /* Entrée à l'accueil (et le bouton « Continuer ») : reprend la dernière carrière, sinon une nouvelle */
  titleEnter() { const c = Save.careers()[0]; if (c) this.openCareerId(c.id); else this.careerAct('new'); },
  /* ---------- liste des carrières ---------- */
  showCareers() {
    this.endSpecial(); this.hideTitle(); this.hideNewc(); this.hideHub();
    this.careersOpen = true; this.syncMenu(); this.renderCareers(); $('careers').classList.add('on');
  },
  hideCareers() { if (!this.careersOpen) return; this.careersOpen = false; $('careers').classList.remove('on'); this.syncMenu(); },
  careerCard(c) {
    const C = CFG.career, k = CAT[c.cat] || CAT.stock, dv = Career.divOf(c.cat, c.div);
    let rank = '—';
    try { const st = Career.standings(c), i = st.findIndex((r) => r.id === 0); if (i >= 0 && (c.round > 0 || c.hist.length)) rank = ord(i + 1); } catch (e) {}
    const team = c.owner && c.owner.name ? c.owner.name : TEAMS[c.team] ? T(Ecuries.of(this.root, c).name) : '';
    const round = c.summary ? T('Bilan') : (c.round + 1) + '/' + Career.races(c), num = c.driver && c.driver.num != null ? c.driver.num : 24;
    return '<div class="ccard" data-cr="open" data-id="' + c.id + '" role="button" tabindex="0">' +
      '<div class="cart" style="--cc:' + k.col + '"><span class="ctag">' + catLogo(c.cat, 'sm') + escH(T(k.name)) + '</span>' + carArt(this) +
      '<span class="cdel" data-cr="del" data-id="' + c.id + '" role="button" tabindex="0" aria-label="' + escH(T('Supprimer la carrière de {n}', { n: (c.driver && c.driver.name) || T('Pilote') })) + '">' + ICON.trash + '</span></div>' +
      '<div class="cbody"><b class="cname">#' + num + ' ' + escH(c.driver && c.driver.name ? c.driver.name : T('Toi')) + '</b>' +
      '<span class="cdiv">' + escH(T(dv.name) + (team ? ' · ' + team : '')) + (c.retired ? ' · ' + T('retraité') : '') + '</span>' +
      '<div class="cstats"><div><small>' + T('Saison') + '</small><b>' + c.season + '</b></div><div><small>' + T('Manche') + '</small><b>' + round + '</b></div><div><small>' + T('Classement') + '</small><b' + (rank === ord(1) ? ' class="gold"' : '') + '>' + rank + '</b></div></div></div></div>';
  },
  renderCareers() {
    const list = Save.careers();
    let h = (this._delUndo && performance.now() < this._delUndo.until ? '<div class="ccard cnew" data-cr="undo" role="button" tabindex="0"><b>' + T('Annuler la suppression') + '</b><span>' + escH((this._delUndo.c.driver && this._delUndo.c.driver.name) || T('Pilote')) + '</span></div>' : '') + list.map((c) => this.careerCard(c)).join('');
    const full = list.length >= Save.MAX_CAREERS;
    h += '<div class="ccard cnew' + (full ? ' off' : '') + '" data-cr="new" role="button" tabindex="0"><span class="cplus">' + ICON.plus + '</span><b>' + T('NOUVELLE CARRIÈRE') + '</b><span>' + (full ? T('Nombre maximal de carrières atteint : supprimes-en une') : T('Crée ton écurie : ton kart, ton moteur, tes couleurs')) + '</span></div>';
    if (list.some(Route.old)) h = '<div class="cavis">' + tic('news') + '<span>' + Palmares.avis() + '</span></div>' + h;          // le jeu prévient avant l'arrivée de la nouvelle carrière
    $('crList').innerHTML = h;
    $('crCount').textContent = list.length ? (list.length > 1 ? T('{n} carrières en cours', { n: list.length }) : T('1 carrière en cours')) : T('Aucune carrière pour l\'instant');
    const CATS = CATEGORIES.filter((k) => !k.fun), n = CATS.filter((k) => Save.unlocked(k.id)).length;
    $('crCats').innerHTML = '<b>' + T('Catégories de carrière débloquées {n} / {t} — hors carrière, tout est ouvert', { n, t: CATS.length }) + '</b>' + CATS.map((k) => { const ok = Save.unlocked(k.id); const pg = ok ? null : CatCareer.progress(this.root.meta, k.id); return '<span class="kchip' + (ok ? ' ok' : '') + '" title="' + escH(ok ? T(k.desc) : T(k.cond) + ' · ' + pg[0] + ' / ' + pg[1]) + '">' + (ok ? '' : ICON.lock) + escH(T(k.name)) + (ok ? '' : ' <small>' + pg[0] + '/' + pg[1] + '</small>') + '</span>'; }).join('');
  },
  careerAct(act, id, el) {
    if (act === 'undo') { if (this._delUndo && performance.now() < this._delUndo.until && Save.restoreCareer(this._delUndo.c)) { this._delUndo = null; this.toast(T('Carrière récupérée.'), 2000); } this.renderCareers(); return; }
    if (act === 'open') { this.openCareerId(id); return; }
    if (act === 'new') { if (Save.count >= Save.MAX_CAREERS) { this.toast(T('Nombre maximal de carrières atteint : supprimes-en une'), 2400); return; } this.persist(); Save.newDraft('stock'); this.linkCareer(); this.hideCareers(); this.setMode('career'); this.showNewc(); return; }
    if (act === 'del') {
      const c = Save.careers().find((x) => x.id === id), who = (c && c.driver && c.driver.name) || T('Pilote');
      if (el._t && performance.now() - el._t < 6000) {
        const cur = this.career && this.career.id === id, copy = JSON.parse(JSON.stringify(c)); Save.deleteCareer(id); if (cur) this.linkCareer();
        this._delUndo = { c: copy, until: performance.now() + 15000 };
        this.toast(T('Carrière de {n} supprimée — touche Annuler dans la liste pour la récupérer (15 s).', { n: who }), 5000); this.renderCareers(); return;
      }
      el._t = performance.now(); el.classList.add('ask'); el.setAttribute('aria-label', T('Toucher encore pour confirmer la suppression de la carrière de {n}', { n: who }));
      this.toast(T('Supprimer la carrière de {n} ? Touche encore la corbeille pour confirmer.', { n: who }), 4200);
      setTimeout(() => { if (el.isConnected) { el._t = 0; el.classList.remove('ask'); } }, 6000);
    }
  },
  openCareerId(id) {
    this.persist(); const c = Save.selectCareer(id); if (!c) { this.showCareers(); return; }
    this.linkCareer(); this.hideCareers(); this.hideTitle();
    if (c.driver && c.driver.num != null) { this.root.meta.paint.num = c.driver.num; this.applyPaint && this.applyPaint(); }
    this.gridMode = null; this.hubTab = 'home'; this.enterHub();
  },
  /* ---------- réglages ---------- */
  renderSettings() {
    $('setTitle').textContent = T('RÉGLAGES');
    $('setNav').innerHTML = SET_GROUPS.map((g) => '<div class="sgrp' + (g.id === this.setGroup ? ' on' : '') + '" data-g="' + g.id + '" role="button"><b>' + T(g.name) + '</b><span>' + T(g.desc) + '</span></div>').join('');
    const row = (t, sub, chips) => '<div class="srow"><div class="sl"><b>' + T(t) + '</b>' + (sub ? '<small>' + T(sub) + '</small>' : '') + '</div><div class="chips">' + chips + '</div></div>';
    const chip = (a, t, cls) => '<div class="chip' + (cls ? ' ' + cls : '') + '" data-sa="' + a + '" role="button">' + T(t) + '</div>';
    const g = this.setGroup, race = this.paused && this.race.state !== 'menu'; let h = '', adv = '';
    if (g === 'game') {
      h = this.optRows(['game']) +
        row('Comment jouer', 'Commandes, règles de course, stands, carrière, en ligne et tes données', chip('how', 'Ouvrir ▸') + chip('tuto', 'Tutoriel ▸')) +
        row('Sauvegarde', 'Exporter ta partie (carrières, réglages, trophées, circuits créés ; ni le compte en ligne, ni les replays) ou importer une copie : confirmation demandée avant tout remplacement.', chip('export', 'Exporter') + chip('import', 'Importer')) +
        '<textarea id="slText" rows="2" spellcheck="false" aria-label="' + T('Sauvegarde') + '" placeholder="' + T('Colle ici une sauvegarde puis touche Importer (sinon un fichier sera demandé)') + '"></textarea><div class="note" id="slMsg"></div>' +
        (Save.ok ? '' : row('Sauvegarde indisponible', 'Le navigateur refuse d\'écrire : la progression sera perdue à la fermeture. Exporte ta partie maintenant pour garder une copie.', chip('export', 'Exporter maintenant', 'danger'))) +
        (Save.avantImportInfo && Save.avantImportInfo() ? row('Copie d\'avant import', 'La partie gardée avant le dernier import ou remplacement. La restaurer échange les deux parties : rien n\'est perdu.', chip('restoreimp', 'Restaurer')) : '');
      adv = row('Hors ligne et voix', 'État de la copie hors ligne et des voix enregistrées sur cet appareil. Les voix se téléchargent à la demande (environ 8 Mo par langue) ; sans elles, la synthèse du navigateur prend le relais.', chip('voixdl', 'Télécharger les voix') + chip('voixpurge', 'Effacer les voix téléchargées') + chip('majcheck', 'Vérifier les mises à jour')) +
        '<div class="note" id="pwaEtat"></div>' +
        row('Journal technique', 'Les dernières erreurs vues par le jeu sur cet appareil (jamais envoyées). À copier si tu signales un bug.', chip('journal', 'Copier')) +
        row('Tout effacer', 'Efface sur cet appareil : carrières, trophées, livrée, réglages, replays, pseudo d\'invité, session connectée, copie hors ligne et voix téléchargées. Ton compte et ta sauvegarde en ligne ne sont pas effacés (Mon compte → Supprimer mon compte).', chip('wipe', 'Effacer', 'danger')) +
        row('Crédits', 'Les outils, polices, pictogrammes, personnages et voix utilisés par le jeu, avec leurs licences.', chip('credits', 'Voir')) + '<div class="credits" id="slCred" hidden></div>';
    } else if (g === 'online') {
      const chatOff = typeof netStore === 'function' && netStore('ovalia.chatoff.v1', 0) === 1;
      const freeOff = typeof netStore === 'function' && netStore('ovalia.chatfree.v1', 0) === 1;
      const invis = typeof Social !== 'undefined' && Social.invisible();
      const bl = typeof netBlockedList === 'function' ? netBlockedList() : [];
      h = '<div class="note lead">' + T('Discussion des salons en ligne. « Bavardage radio » (Réglages → Son) concerne les commentateurs, pas les autres joueurs.') + '</div>' +
        row('Discussion du salon', 'Masquée : tu ne vois plus les messages des autres joueurs.', chip('chathide', chatOff ? 'Masquée' : 'Affichée', chatOff ? '' : 'on')) +
        row('Texte libre (salons avec code)', 'Coupé : seuls les messages tout faits partent de ton appareil. Les salons publics sont toujours en messages tout faits.', chip('chatfree', freeOff ? 'Coupé' : 'Autorisé', freeOff ? '' : 'on')) +
        row('Mode invisible', 'Tes amis te voient hors ligne ; tu ne reçois plus les invitations en direct.', chip('invis', invis ? 'Activé' : 'Coupé', invis ? 'on' : '')) +
        row('Joueurs bloqués', bl.length ? bl.map((x) => escH(x.n)).join(', ') : 'Personne pour l\'instant. Le blocage se fait dans le salon, sur un message.', bl.map((x) => chip('unblock:' + encodeURIComponent(x.n), 'Débloquer')).join('')) +
        row('Compte et vie privée', 'Sauvegarde en ligne, mot de passe, suppression du compte : dans Mon compte.', chip('account', 'Ouvrir Mon compte ▸'));
    } else if (g === 'ctrl') h = row('Touches et essai en direct', 'Choisis tes touches, règle ta manette, ton volant ou le tactile, et essaie tout de suite', chip('calib', 'Ouvrir ▸', 'on')) + this.optRows(['ctrl']);
    else if (g === 'race') h = '<div class="note lead">' + T('Course rapide et carrière, dès la prochaine course. En ligne et dans les défis, les règles sont les mêmes pour tous.') + '</div>' + this.optRows(['dur']) + '<div class="note">' + T('La durée ci-dessus est celle de la course rapide ; en carrière, elle se choisit à la création et dans le QG.') + '</div>' + this.optRows(['start']) + this.optRows(['foes']);
    else if (g === 'gfx') h = this.optRows(['gfx']) + (document.fullscreenEnabled || document.webkitFullscreenEnabled ? row('Plein écran', '', chip('fs', 'Basculer')) : '') + (race ? row('Photo de la course', 'Tourne autour de la voiture et enregistre l\'image', chip('photo', 'Ouvrir ▸')) : '');
    else h = this.optRows([g]) + (g === 'hud' ? '<div class="note">' + T('Affichage en course : taille × texte = ×{n} (plafond ×1,35 pour ne pas couvrir la piste).', { n: dec(hudScale(this.profile.opt), 2) }) + '</div>' : '') + (g !== 'drive' ? '' : race && !Duo.on ? row('Régler les vues', 'Champ, distance, hauteur, angle et secousses de chaque caméra, avec le résultat sous les yeux', chip('views', 'Ouvrir ▸')) : row('Régler les vues', 'Champ, distance, hauteur, angle et secousses : ouvre ce réglage en pause, pendant une course, pour voir le résultat', ''));
    if (SET_FOLDS[g]) h += '<h3 class="sadv">' + T('Avancé') + '</h3>';
    for (const [id, t, d] of SET_FOLDS[g] || []) {
      let b = id === 'adv' ? adv : this.optRows([id]); if (id === 'gfx2') b += this.benchRow();
      if (id === 'post' && Gfx.conf(this.profile.opt).look < 3) b += '<div class="note">' + T('Effets d\'image (flou de vitesse, profondeur de champ, halo…) : ils se règlent en Hyper et Hyper Max, les seuls niveaux qui les calculent.') + '</div>';
      if (!b) continue; const on = this.setFold === id;
      h += '<div class="sfold' + (on ? ' on' : '') + '"><div class="sfh" data-sf="' + id + '" role="button" aria-expanded="' + on + '"><div><b>' + T(t) + '</b><small>' + T(d) + '</small></div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></div><div class="sfb"' + (on ? '' : ' hidden') + '>' + b + '</div></div>';
    }
    $('setRows').innerHTML = h;
    $('setNote').textContent = Save.ok ? T('Les réglages sont enregistrés automatiquement.') : T('Sauvegarde indisponible : les réglages seront perdus à la fermeture.');
    if (g === 'game') this.pwaEtatMaj();
  },
  /* un thème replié s'ouvre à sa place, un seul à la fois */
  foldSetting(id) {
    this.setFold = this.setFold === id ? '' : id;
    for (const f of document.querySelectorAll('#setRows .sfold')) { const h = f.firstElementChild, on = h.dataset.sf === this.setFold; f.classList.toggle('on', on); h.setAttribute('aria-expanded', on); f.lastElementChild.hidden = !on; }
    const o = document.querySelector('#setRows .sfold.on'); if (o) o.scrollIntoView({ block: 'start', behavior: 'smooth' });
  },
  showSettings() {
    const menu = (this.titleOpen || this.quickOpen || this.hubOpen || this.m2Open);          // en pause, pas de barre : la course attend dessous
    if (menu && !this.settingsOpen && this.barAt) { this.barBack = this.barAt; this.menuBar('settings', 'tSettings'); }
    this.settingsOpen = true; this.renderSettings(); $('settings').classList.add('on');
  },
  settingsAct(a, el) {
    if (a === 'calib') this.showCalib('settings');
    else if (a === 'fs') this.toggleFullscreen();
    else if (a === 'views') { this.closeSettings(); Vues.open(); }
    else if (a === 'photo') { this.closeSettings(); this.openPhoto(this.player); }
    else if (a === 'bench') { this.runBench(true); this.renderSettings(); }
    else if (a === 'export') this.exportSave();
    else if (a === 'import') this.importSave();
    else if (a === 'how') { this.closeSettings(); this.showHow(); }
    else if (a === 'credits') {
      const box = document.getElementById('slCred'); if (!box) return;
      if (!box.innerHTML) box.innerHTML = CREDITS.map((c) => '<p><b>' + c[0] + '</b> — ' + T(c[1]) + '<br><small>' + c[2] + '</small></p>').join('');
      box.hidden = !box.hidden; el.setAttribute('aria-expanded', String(!box.hidden)); el.textContent = box.hidden ? T('Voir') : T('Masquer');
    }
    else if (a === 'restoreimp') {
      if (el._t && performance.now() - el._t < 4000) {
        const r = Save.restoreAvantImport();
        if (!r.ok) { this.toast(T('Restauration impossible : ta partie actuelle est intacte.'), 3000); return; }
        this.root = Save.load(); this.linkCareer(); this.setMode('quick'); this.gridMode = null; Input.setKeys(Save.keys);
        this.applyUpgrades(this.player); this.applyOptions(); this.applyPaint && this.applyPaint();
        this.renderSettings(); this.toast(T('Copie d\'avant import restaurée. L\'autre partie est gardée à sa place.'), 3400); return;
      }
      el._t = performance.now(); el.textContent = T('CONFIRMER ?');
      setTimeout(() => { if (el.isConnected && el._t) { el._t = 0; el.textContent = T('Restaurer'); } }, 4000);
    }
    else if (a === 'voixdl') this.voixDownload(el);
    else if (a === 'voixpurge') { const G = this; (window.PWA && PWA.purgerVoix ? PWA.purgerVoix() : Promise.resolve(0)).then((n) => { G.toast(n ? T('Voix téléchargées effacées ({n} fichiers)', { n }) : T('Aucune voix téléchargée à effacer'), 3000); G.renderSettings(); }); }
    else if (a === 'majcheck') { if (window.PWA && PWA.verifier(true)) this.toast(T('Vérification des mises à jour…'), 2000); else this.toast(T('Hors ligne non disponible ici (page ouverte depuis le disque ?).'), 3000); setTimeout(() => this.pwaEtatMaj(), 2500); }
    else if (a === 'journal') {
      const txt = (window.OVALIA_JOURNAL && OVALIA_JOURNAL.text()) || '';
      if (!txt) { this.toast(T('Journal vide : aucune erreur enregistrée.'), 2200); return; }
      const done = () => this.toast(T('Journal copié'), 2000);
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => this.toast(T('Copie impossible sur ce navigateur.'), 2400));
    }
    else if (a === 'chathide') { netStoreSet('ovalia.chatoff.v1', netStore('ovalia.chatoff.v1', 0) === 1 ? 0 : 1); this.renderSettings(); }
    else if (a === 'chatfree') { netStoreSet('ovalia.chatfree.v1', netStore('ovalia.chatfree.v1', 0) === 1 ? 0 : 1); this.renderSettings(); }
    else if (a === 'invis') { Social.setInvisible(!Social.invisible()); this.renderSettings(); this.homeBar && this.homeBar(); }
    else if (a.startsWith('unblock:')) { netUnblock(decodeURIComponent(a.slice(8))); this.renderSettings(); }
    else if (a === 'account') { this.closeSettings(); this.showM2('account', null); }
    else if (a === 'tuto') { this.closeSettings(); if (this.paused) this.setPause(false); Tuto.start(this); }
    else if (a === 'wipe') {
      if (el._t && performance.now() - el._t < 3000) { this.wipeAll(); return; }
      el._t = performance.now(); el.textContent = T('CONFIRMER ? TOUT SERA PERDU');
      setTimeout(() => { if (el.isConnected && el._t) { el._t = 0; el.textContent = T('Effacer'); } }, 3000);
    }
  },
  /* test de performance (premier lancement, ou bouton des réglages) : il fixe le niveau utilisé par Auto */
  benchRow() {
    const o = Save.opt, b = this.benchRes, lv = Gfx.level(Object.assign({}, o, { quality: 0 }));
    return '<div class="srow"><div class="sl"><b>' + T('Test de performance') + '</b><small>' + T('Auto utilise le niveau {l}.', { l: T(GFX_NAMES[lv]) }) + (b && b.ms > 0 ? ' ' + T('Mesure : {n} ms par image.', { n: String(b.ms).replace('.', I18N.lang === 'en' ? '.' : ',') }) : '') + '</small></div><div class="chips"><div class="chip" data-sa="bench" role="button">' + T('Relancer le test') + '</div></div></div>';
  },
  async runBench(say) {
    if (this._benchBusy) return this.benchRes; this._benchBusy = true;
    try {
      this.complete();          // demandé depuis un menu : la scène mesurée est une vraie course, décor et voitures compris
      const b = this.benchRes = await Gfx.benchAsync(this); Save.opt.autoLv = b.lv; Save.opt.autoTop = b.lv; this.persist(); this.applyOptions();          // autoTop : plafond pour remonter (15m-perf.js)
      if (say) { this.toast(T('Niveau proposé : {l}', { l: T(GFX_NAMES[b.lv]) }), 2200); if (this.settingsOpen) this.renderSettings(); }
      return b;
    } finally { this._benchBusy = false; }
  },
  /* premier lancement : le test se fait derrière l'écran de chargement de la première course (15zk-finitions.js), sur cette course. Avant, il se faisait
     au menu, une seconde après l'ouverture : il fallait donc y construire toute une course. Pas en ligne : le départ est commun */
  benchDue() { return !Save.opt.autoLv && !this.netRun && !this._benchBusy && !/[?&]fixedres=1/.test(location.search); },
  async benchFirst() {
    await this.runBench(false);
    if (this.worldLevel !== this.sceneryLevel()) { this.setTrack(Track.id); PitPaint.paint(this); Vif.start(this); }          // décor du niveau retenu
  },
  /* état hors ligne / voix, rempli après le rendu (lectures asynchrones du cache) */
  async pwaEtatMaj() {
    const el = $('pwaEtat'); if (!el) return;
    const parts = [];
    if (!window.PWA || !PWA.etat.dispo) parts.push(T('Copie hors ligne : non disponible ici (il faut le jeu servi en https).'));
    else {
      const c = await PWA.demanderEtat();
      parts.push(c && c.copie ? T('Copie hors ligne : {n} fichiers sur cet appareil.', { n: c.fichiers }) : T('Copie hors ligne : pas encore créée (première visite en cours ?).'));
      if (PWA.etat.echec) parts.push(T('Dernière vérification de mise à jour : échec.'));
    }
    if (typeof Voix !== 'undefined' && Voix.cacheEtat) {
      const v = await Voix.cacheEtat();
      parts.push(v.total ? T('Voix : {a}/{b} paquets sur cet appareil.', { a: v.cached, b: v.total }) : T('Voix : liste non chargée (ouvre une course ou télécharge-les).'));
    }
    if (el.isConnected) el.textContent = parts.join(' ');
  },
  async voixDownload(el) {
    if (typeof Voix === 'undefined' || !Voix.downloadAll) return;
    el.textContent = T('Téléchargement…');
    const r = await Voix.downloadAll((a, b) => { if (el.isConnected) el.textContent = T('Voix {a}/{b}…', { a, b }); });
    this.toast(r.ok ? T('Voix téléchargées : elles marcheront hors ligne.') : T('Voix incomplètes ({a}/{b}) : réessaie avec du réseau.', { a: r.cached, b: r.total }), 3400);
    this.renderSettings();
  },
  wipeAll() {
    /* déconnexion locale d'abord : sinon l'envoi automatique renverrait la partie vide par-dessus la sauvegarde en ligne.
       Le compte en ligne lui-même n'est pas supprimé (Mon compte → Supprimer mon compte). */
    try { if (typeof Online !== 'undefined') { if (NetRoom.on) NetRoom.leave(); Online.me = null; Online.guest = null; } } catch (e) { /* déjà hors ligne */ }
    this.root = Save.wipe(); this.linkCareer(); this.setMode('quick'); this.gridMode = null;
    Input.setKeys(Save.keys); for (const k of ['steer', 'gas', 'brake']) delete Input.padMap[k];
    this.applyUpgrades(this.player); this.applyOptions(); this.applyPaint && this.applyPaint(); Sound.setVolume(volOf(Save.opt.vol, 60));
    /* pas de persist() ici : « tout effacer » ne réécrit pas aussitôt une sauvegarde neuve ;
       elle naîtra au premier vrai changement. Les replays (IndexedDB) sont attendus, échec dit. */
    this.renderSettings(); this.homeBar && this.homeBar();
    /* purge aussi la copie hors ligne et les voix téléchargées (D28) : « tout effacer » doit tout effacer */
    if (window.caches) caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('ovalia')).map((k) => caches.delete(k)))).catch(() => {});
    Rejeux.clear().then(
      () => this.toast(T('Reparti de zéro sur cet appareil, session déconnectée. Ton compte en ligne, lui, existe toujours.'), 3600),
      () => this.toast(T('Données effacées, mais les replays n\'ont pas pu être supprimés sur cet appareil.'), 4200));
  },
  slotMsg(t) { const m = $('slMsg'); if (m) m.textContent = t; else if (t) this.toast(t, 2600); },
  importSave() { const ta = $('slText'), t = ta ? ta.value.trim() : ''; if (t.length > 20 && t[0] === '{') this.doImport(t); else $('slFile').click(); },
  doImport(text) {
    const info = Save.importInfo(text);
    if (!info.ok) { this.slotMsg(info.error === 'size' ? T('Fichier trop gros') : info.error === 'old' ? T('Sauvegarde de l\'ancienne version : elle ne peut pas être reprise') : info.error === 'sum' ? T('Sauvegarde abîmée (somme de contrôle fausse) : rien n\'a été modifié') : T('Sauvegarde invalide : rien n\'a été modifié')); return; }
    const apply = () => {
      const r = Save.importText(text);
      if (!r.ok) { this.slotMsg(r.error === 'write' ? T('Import impossible : le navigateur a refusé d\'écrire (stockage plein ou bloqué). Ta partie actuelle est intacte.') : T('Sauvegarde invalide : rien n\'a été modifié')); return; }
      this.root = Save.load(); this.linkCareer(); this.setMode('quick'); this.gridMode = null; Input.setKeys(Save.keys);
      this.applyUpgrades(this.player); this.applyOptions(); this.applyPaint && this.applyPaint();
      const ta = $('slText'); if (ta) ta.value = '';
      this.slotMsg(T('Sauvegarde importée. Une copie de l\'ancienne partie reste sur cet appareil.') + (r.over ? ' ' + T('{n} carrière(s) au-delà de la limite de 60 n\'ont pas été reprises.', { n: r.over }) : ''));
    };
    /* confirmation chiffrée avant de remplacer la partie actuelle (une copie de l'ancienne est gardée sur l'appareil) */
    const cur = Save.count;
    if (this.m3Pop) this.m3Pop(T('Importer cette sauvegarde ?'),
      [T('Elle contient {c} carrière(s), {t} trophée(s) et {k} circuit(s) créé(s).', { c: info.careers, t: info.trophies, k: info.tracks }),
       T('Elle remplace ta partie actuelle ({c} carrière(s)). Une copie de l\'ancienne partie est gardée sur cet appareil.', { c: cur }),
       ...(info.over ? [T('Attention : {n} carrière(s) au-delà de la limite de 60 ne seront pas reprises.', { n: info.over })] : [])],
      [['ok', T('IMPORTER ET REMPLACER')], ['no', T('ANNULER'), 1]], (k) => { if (k === 'ok') apply(); else this.slotMsg(T('Import annulé : rien n\'a été modifié')); });
    else apply();
  }
});

Object.assign(I18N.en, {
  'Supprimer la carrière de {n}': 'Delete {n}\'s career',
  'Carrière de {n} supprimée': '{n}\'s career deleted',
  'Toucher encore pour confirmer la suppression de la carrière de {n}': 'Tap again to confirm deleting {n}\'s career',
  'Supprimer la carrière de {n} ? Touche encore la corbeille pour confirmer.': 'Delete {n}\'s career? Tap the bin again to confirm.',
  'Carrières, trophées, livrée, réglages et replays seront effacés : repartir de zéro.': 'Careers, trophies, livery, settings and replays will be erased: start from scratch.',
  'Importer cette sauvegarde ({a} carrière(s), {b} course(s){n}) remplacera ta partie actuelle ({c} carrière(s), {d} course(s)). Touche encore Importer pour confirmer.': 'Importing this save ({a} career(s), {b} race(s){n}) will replace your current game ({c} career(s), {d} race(s)). Tap Import again to confirm.'
});          // B16/B17/B18

Object.assign(I18N.en, { 'Accessibilité': 'Accessibility', 'Texte, couleurs, mouvements, une main': 'Text, colours, motion, one hand', 'La durée ci-dessus est celle de la course rapide ; en carrière, elle se choisit à la création et dans le QG.': 'The length above is the quick-race length; in career it is chosen at creation and in the HQ.', 'Carrière de {n} supprimée — touche Annuler dans la liste pour la récupérer (15 s).': '{n}\u2019s career deleted \u2014 tap Undo in the list to get it back (15s).', 'Carrière récupérée.': 'Career restored.', 'Annuler la suppression': 'Undo deletion' });

Object.assign(I18N.en, { 'Tutoriel reporté : on te le reproposera après ta première course (ou Réglages, Partie).': 'Tutorial postponed: we will offer it again after your first race (or Settings, Game).' });

Object.assign(I18N.en, { 'Affichage en course : taille × texte = ×{n} (plafond ×1,35 pour ne pas couvrir la piste).': 'Race display: size \u00d7 text = \u00d7{n} (capped at \u00d71.35 so it does not cover the track).' });

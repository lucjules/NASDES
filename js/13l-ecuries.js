'use strict';
/* =====================================================================
   Audit 8 (lot G, § 2.11) · LES ÉCURIES : identité, histoire, éditeur — logique pure, sans DOM.
   - Les écuries du jeu sont inventées, avec chacune un nom, deux couleurs, une voiture (13j-concepts.js) et une histoire (TEAM_BIO).
   - Éditeur : chaque joueur peut renommer les écuries et leurs pilotes, et repeindre les voitures, sur son appareil. Les réglages
     tiennent dans meta.teams (commun à toutes les carrières) et se partagent par code, comme les livrées. Le jeu ne distribue aucune marque.
   - Ecuries.sync réécrit TEAMS sur place : les noms et couleurs du jeu (DEF), puis ceux du joueur, puis l'écurie fondée dans la
     carrière en cours (13m-patron.js). Tous les écrans et la course lisent TEAMS : rien d'autre à changer.
   - t.col est la couleur des textes (éclaircie si elle est trop sombre pour l'interface), t.body celle de la carrosserie.
   Les pilotes renommés le sont en course rapide et dans les nouvelles carrières (une carrière commencée garde ses pilotes).
   ===================================================================== */
const TEAM_BIO = [
  { y: 1998, t: 'Un garage familial devenu écurie : trois mécaniciens, un camion, et l\'habitude de finir les courses que les autres abandonnent.' },
  { y: 2009, t: 'Née dans une école d\'ingénieurs : toujours une idée d\'avance, et souvent un budget de retard.' },
  { y: 1987, t: 'Un préparateur de moteurs qui s\'est pris au jeu. Ses mécaniciens s\'entraînent aux arrêts même le dimanche.' },
  { y: 2003, t: 'Fondée par deux pilotes rivaux qui ne se parlaient plus. Ils dirigent l\'écurie ensemble depuis.' },
  { y: 1979, t: 'Venue du froid : elle a appris la course sur les lacs gelés et ne se plaint jamais de la pluie.' },
  { y: 1964, t: 'L\'équipe d\'usine d\'un constructeur : beaucoup de moyens, beaucoup de réunions, beaucoup de titres.' },
  { y: 1992, t: 'La référence du plateau. On y entre champion, on en sort légende ou remplacé.' },
  { y: 2012, t: 'Une petite équipe de terrain, connue pour repérer les jeunes pilotes avant tout le monde.' },
  { y: 2006, t: 'Créée par une ancienne championne : ici, seul le chronomètre a raison.' },
  { y: 1971, t: 'Des métallurgistes passionnés, qui fabriquent eux-mêmes presque toutes leurs pièces.' },
  { y: 1958, t: 'La plus ancienne écurie du plateau. Son premier camion est encore garé devant l\'atelier.' },
  { y: 2015, t: 'Une équipe invitée, toute en noir, qui choisit ses courses et n\'explique jamais pourquoi.' },
  { y: 2018, t: 'Des amis d\'enfance qui louent un box à la saison et repartent souvent avec un trophée.' },
  { y: 1983, t: 'Un atelier de village : la voiture est montée le soir, après le travail.' },
  { y: 1995, t: 'Une écurie de passionnés, invitée quand il reste de la place sur la grille.' }
];

const Ecuries = (() => {
  const N0 = TEAMS.length, REF = TEAMS.concat(TEAMS_GUEST), DEF = REF.map((t) => Object.assign({}, t)), NT = REF.length;
  const PIL = LIVERIES.map((l) => l[3]), NAME = 24, DRV = 20;
  const hexN = (s) => parseInt(String(s).slice(1), 16) || 0;
  /* un nom affiché dans l'interface : ni balise, ni guillemet, ni accolade (paramètres des traductions), espaces simples */
  const clean = (s, n) => Array.from(String(s == null ? '' : s).replace(/[<>"`{}&\\\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim()).slice(0, n).join('').trim();
  const cleanF = (s, n) => { const t = clean(s, n); return typeof netFilter === 'function' ? netFilter(t).trim() : t; };          // noms partagés par code OVE1 : filtrés comme le chat (D50)
  const lum = (h) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(h >> 16 & 255) + 0.7152 * f(h >> 8 & 255) + 0.0722 * f(h & 255); };
  /* couleur d'un texte sur l'interface sombre : la même teinte, éclaircie par pas jusqu'à rester lisible */
  function uiCol(h) {
    let r = h >> 16 & 255, g = h >> 8 & 255, b = h & 255;
    for (let k = 0; k < 20 && lum(r << 16 | g << 8 | b) < 0.2; k++) { r = Math.round(r + (255 - r) * 0.12); g = Math.round(g + (255 - g) * 0.12); b = Math.round(b + (255 - b) * 0.12); }
    return hex6(r << 16 | g << 8 | b);
  }
  const col = (v) => (typeof v === 'number' && isFinite(v) && v >= 0 && v <= 0xffffff ? Math.round(v) : null);
  /* pilotes d'une écurie en course rapide : ids 2i + 1 et 2i + 2 (Meta.teamOf) */
  const seatK = (i, k) => 2 * i + k, drvDef = (i, k) => PIL[seatK(i, k)] || '';
  /* ---------- réglages du joueur : { numéro d'écurie : { n nom, c carrosserie, a accent, d [pilote 1, pilote 2] } }, seulement ce qui change ---------- */
  function san(x) {
    const o = {}; if (!x || typeof x !== 'object' || Array.isArray(x)) return o;
    for (let i = 0; i < NT; i++) {
      const q = x[i]; if (!q || typeof q !== 'object') continue; const e = {}, n = cleanF(q.n, NAME), c = col(q.c), a = col(q.a);
      if (n && n !== DEF[i].name) e.n = n; if (c != null && c !== hexN(DEF[i].col)) e.c = c; if (a != null && a !== hexN(DEF[i].c2)) e.a = a;
      if (Array.isArray(q.d)) { const d = [0, 1].map((k) => { const s = drvDef(i, k) ? cleanF(q.d[k], DRV) : ''; return s === drvDef(i, k) ? '' : s; }); if (d[0] || d[1]) e.d = d; }
      if (Object.keys(e).length) o[i] = e;
    }
    return o;
  }
  const ovOf = (root) => { const m = root && root.meta; if (!m) return {}; return m.teams || (m.teams = {}); };
  /* réécrit TEAMS (sur place) : le jeu, puis le joueur, puis l'écurie de la carrière en cours */
  function sync(root) {
    const ov = ovOf(root), cr = root && root.career, bs = cr && cr.started && cr.boss && typeof Patron !== 'undefined' && Patron.on(cr) ? cr.boss : null;
    REF.forEach((t, i) => {
      const o = ov[i] || {}, D = DEF[i];
      t.name = o.n || D.name; t.body = o.c != null ? o.c : hexN(D.col); t.col = uiCol(t.body); t.c2 = o.a != null ? hex6(o.a) : D.c2; t.base = D.base; t.cpt = -1; t.own = false;
      for (const k of [0, 1]) if (LIVERIES[seatK(i, k)]) LIVERIES[seatK(i, k)][3] = (o.d && o.d[k]) || drvDef(i, k);
    });
    if (bs && REF[bs.t]) { const t = REF[bs.t]; t.name = bs.name; t.body = bs.col; t.col = uiCol(bs.col); t.c2 = hex6(bs.c2); t.cpt = bs.eng ? Concept.OWN : bs.cpt; t.own = true; }
    return REF;
  }
  /* une retouche de l'éditeur : p = { n } | { c } | { a } | { d0 } | { d1 } ; un champ vide ou d'origine revient au réglage du jeu */
  function set(root, i, p) {
    if (!(i >= 0 && i < NT)) return; const ov = ovOf(root), e = Object.assign({}, ov[i]), d = (e.d || ['', '']).slice();
    if ('n' in p) e.n = p.n; if ('c' in p) e.c = p.c; if ('a' in p) e.a = p.a; if ('d0' in p) d[0] = p.d0; if ('d1' in p) d[1] = p.d1; e.d = d;
    const s = san(Object.assign({}, ov, { [i]: e })); if (s[i]) ov[i] = s[i]; else delete ov[i];
    sync(root);
  }
  function reset(root, i) { const ov = ovOf(root); if (i == null || i < 0) for (const k in ov) delete ov[k]; else delete ov[i]; sync(root); }
  /* ce que l'éditeur affiche pour l'écurie i (avant l'écurie de la carrière, qui se règle ailleurs) */
  function view(root, i) {
    const o = ovOf(root)[i] || {}, D = DEF[i];
    return { i, guest: i >= N0, name: o.n || D.name, def: D.name, body: o.c != null ? o.c : hexN(D.col), acc: o.a != null ? o.a : hexN(D.c2), drv: [0, 1].map((k) => (o.d && o.d[k]) || drvDef(i, k)), mod: !!ovOf(root)[i], bio: TEAM_BIO[i] };
  }
  /* carrosserie et accent d'une voiture de l'écurie : un accent qui se confond avec la carrosserie devient clair ou foncé. Une seule règle pour les deux pilotes (15zzj-garage.js pour le joueur, Meta.livery pour les autres) */
  function pair(t) { const b = t.body != null ? t.body : hexN(t.col), a = t.c2 ? hexN(t.c2) : 0x161b2e, x = lum(b), y = lum(a), r = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); return [b, r < 1.6 ? (x > 0.35 ? 0x161b2e : 0xf2f4f7) : a]; }
  /* l'écurie d'une carrière qui n'est peut-être pas celle en cours (accueil, liste des carrières) */
  function of(root, c) { const b = c && !c.owner && c.boss; if (b) return { name: b.name, body: b.col, acc: b.c2, own: true }; const v = c && c.team >= 0 && c.team < NT ? view(root, c.team) : null; return v ? { name: v.name, body: v.body, acc: v.acc, own: false } : null; }
  const count = (root) => Object.keys(ovOf(root)).length;
  /* ---------- code de partage : « OVE1: » + JSON en base 64 (alphabet des URL) + « . » + somme de contrôle (comme les livrées, 15q-custom.js) ---------- */
  function code(root) {
    const ov = san(ovOf(root)), L = Object.keys(ov).map((i) => { const o = ov[i]; return [+i, o.n || 0, o.c != null ? o.c : -1, o.a != null ? o.a : -1].concat(o.d ? o.d : []); });
    const b = btoa(unescape(encodeURIComponent(JSON.stringify(L)))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
    return 'OVE1:' + b + '.' + lvSum(b);
  }
  function read(txt) {
    const m = /OVE1:([A-Za-z0-9_-]{2,9000})\.([0-9a-z]{4})/.exec(String(txt || '').replace(/\s+/g, '')); if (!m || lvSum(m[1]) !== m[2]) return null;
    try {
      let b = m[1].replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '=';
      const L = JSON.parse(decodeURIComponent(escape(atob(b)))); if (!Array.isArray(L)) return null;
      const x = {}; for (const q of L.slice(0, NT)) if (Array.isArray(q) && Number.isInteger(q[0])) x[q[0]] = { n: q[1] || '', c: q[2], a: q[3], d: [q[4] || '', q[5] || ''] };
      return san(x);
    } catch (e) { return null; }
  }
  function load(root, txt) { const x = read(txt); if (!x) return -1; root.meta.teams = x; sync(root); return Object.keys(x).length; }
  return { DEF, N0, NT, NAME, clean, uiCol, lum, san, sync, set, reset, view, pair, of, count, code, read, load };
})();

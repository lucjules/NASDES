'use strict';
/* =====================================================================
   FICHIERS CHARGÉS À LA DEMANDE (docs/DEMARRAGE.md)
   index.html charge le cœur du jeu. Le reste arrive par paquets, au moment où il sert : les formes de la voiture choisie, l'arrivée de son
   sport, les lieux des discussions, l'anglais. Un paquet demandé tôt (une voiture choisie au menu) est prêt quand la course part.
   Hors ligne, tout est déjà dans la copie du jeu (sw.js) : chaque fichier d'ici y est aussi.
   Un nouveau paquet : une ligne dans LISTE, et son fichier hors d'index.html. Il ne doit rien entourer ni remplacer ailleurs, ni
   toucher aux tables du jeu (TRACKS, DISC, CAT… : relevées au chargement, l'anti-triche y verrait une modification) : il s'exécute après tous les autres. Qui s'en sert demande d'abord pret(), sinon charge() et attend.
   ===================================================================== */
const Paquets = (() => {
  /* nom : [fichiers, paquets à charger avant] */
  const LISTE = {
    en: [['00b-lang-en', '00c-lang-en-2027']],
    /* carrosseries */
    caisse: [['05t-stockcar']], kart: [['05t-kart']], mono: [['05u-monoplaces']], epoquesF1: [['05u-epoques'], ['mono']], terre: [['05v-terre']], lourds: [['05va-lourds'], ['terre']],
    fermees: [['05u-fermees'], ['caisse']], endurance: [['05w-endurance'], ['fermees']], rallycross: [['05x-terre-fermees'], ['fermees', 'terre']], epoques: [['05xa-epoques-fermees', '05xb-epoques-tourisme'], ['endurance', 'rallycross']],
    /* avant et après la course */
    gestes: [['06h-gestes']], grilles: [['15zzhb-grilles']], fete: [['06m-fete', '06n-fete-lieux', '15zfb-arrivees']],
    circuit: [['15zfc-arrivees-circuit'], ['fete']], routes: [['15zfd-arrivees-routes'], ['fete']], ovales: [['15zfe-arrivees-ovales'], ['fete']], pistes: [['15zff-arrivees-terre'], ['fete']], spectacle: [['15zfg-arrivees-spectacle'], ['fete']],
    /* décor des circuits du fun */
    fous: [['05sh-lieux-fous', '05si-lieux-fous-2', '05sj-lieux-fous-3', '05sk-lieux-fous-4', '05sl-lieux-fous-5']],
    /* lieux des discussions de la carrière */
    lieux: [['06n-lieux-kart', '06o-lieux-sports', '06p-lieux-familles']]
  };
  /* quelle carrosserie (DISCIPLINES.body) est dans quel paquet ; les autres sont des stock-cars */
  const FORMES = { kart: 'kart', f1: 'mono', fr: 'mono', fs: 'mono', fe: 'mono', indy: 'mono', smod: 'mono', sprint: 'terre', midget: 'terre', mod: 'terre', mower: 'terre', heavy: 'lourds', gt: 'fermees', tour: 'fermees', truck: 'fermees',
    hyper: 'endurance', proto: 'endurance', vintage: 'endurance', drift: 'endurance', rx: 'rallycross', late: 'rallycross', legends: 'rallycross', derby: 'rallycross', monster: 'rallycross' };
  const ARRIVEE = { kart: 'fete', gp: 'circuit', fesp: 'circuit', freg: 'circuit', fe: 'circuit', gt: 'circuit', indy: 'circuit', tour: 'routes', proto: 'routes', hyper: 'routes', heavy: 'routes', late: 'ovales', truck: 'ovales', stock: 'ovales', retro: 'ovales',
    dirt: 'pistes', sprint: 'pistes', midget: 'pistes', legends: 'pistes', smod: 'pistes', rx: 'spectacle', drift: 'spectacle', derby: 'spectacle', monster: 'spectacle', mower: 'spectacle' };
  const faits = new Set(), jobs = new Map(); let attente = 0;
  const pret = (...noms) => noms.every((n) => faits.has(n));
  /* un fichier ; le réseau coupe : on réessaie, de moins en moins souvent, tant que la page est ouverte */
  const fichier = (f) => new Promise((ok) => {
    let essai = 0; const va = () => {
      const s = document.createElement('script'); s.src = 'js/' + f + '.js'; s.async = false; s.onload = () => ok();
      s.onerror = () => { s.remove(); setTimeout(va, Math.min(15000, 500 * 2 ** essai++)); }; document.head.appendChild(s);
    }; va();
  });
  /* les fichiers d'un paquet s'exécutent dans l'ordre, et après ceux dont il a besoin ; les téléchargements vont ensemble (preload) */
  function un(n) {
    if (jobs.has(n)) return jobs.get(n); const [F, D] = LISTE[n];
    for (const f of F) { const l = document.createElement('link'); l.rel = 'preload'; l.as = 'script'; l.href = 'js/' + f + '.js'; document.head.appendChild(l); }
    const j = (async () => { attente++; try { await Promise.all((D || []).map(un)); for (const f of F) await fichier(f); faits.add(n); } finally { attente--; } })(); jobs.set(n, j); return j;
  }
  /* rend une promesse tenue quand tout est là (tout de suite si rien ne manque) */
  const charge = (...noms) => Promise.all(noms.map(un));
  const forme = (kind, mdl) => { const k = kind || 'stock'; return mdl > 0 && typeof Modeles !== 'undefined' && Modeles.isEra(k, mdl) ? (k === 'f1' ? 'epoquesF1' : k === 'kart' ? 'kart' : 'epoques') : FORMES[k] || 'caisse'; };
  /* ce qu'il faut pour une course d'une catégorie (les voitures le demandent elles-mêmes : rebuildCar) */
  const course = (disc) => ['gestes', 'grilles', ARRIVEE[disc] || 'ovales'];
  const voitures = () => [...new Set(Object.values(FORMES).concat('caisse', 'epoques', 'epoquesF1'))];
  /* enCours : un paquet demandé n'est pas encore là */
  return { LISTE, FORMES, ARRIVEE, pret, charge, forme, course, voitures, arrivee: (disc) => ARRIVEE[disc] || 'ovales', tout: () => charge(...Object.keys(LISTE)), fichiers: () => Object.values(LISTE).flatMap((x) => x[0].map((f) => 'js/' + f + '.js')), calme: () => Promise.all([...jobs.values()]), get enCours() { return attente > 0; }, get faits() { return [...faits]; } };
})();
/* le joueur est en anglais (réglage, sinon langue de l'appareil) : ses phrases sont demandées tout de suite, et le jeu démarre avec elles (16-main.js) */
const DEPART_EN = (() => {
  let l = 0; try { l = (JSON.parse(localStorage.getItem('ovalia.save.v3') || '{}').opt || {}).lang | 0; } catch (e) { /* illisible : langue de l'appareil */ }
  return l === 2 || (l !== 1 && detectLang() === 'en') ? chargeAnglais() : null;
})();

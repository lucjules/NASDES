#!/usr/bin/env node
'use strict';
/* Banc des fiches de vérification (refonte R14) : pour chacune des 25 disciplines, ce que fait le jeu en course, comparé à une
   RÉFÉRENCE écrite ici d'après les règlements publics (le banc ne lit pas la référence dans le jeu).
   Points vérifiés :
   - règlement : départ, neutralisations (selon le type de circuit), pénalités, arrêts (voie des stands, ravitaillement), règles propres
     à la série (aileron mobile, deux gommes, hybride, énergie, relais, plateau multi-classes, tour joker, manches à points, score) ;
   - format du week-end (R4, `Weekend.program`, manche normale) ;
   - voiture : silhouette (R12), boîte de collision et maquette 3D comparées à la fiche REAL (±5 %), performances en mode Réaliste
     (fiche REAL contre le calcul du jeu à mi-course, ±5 %) ;
   - affichage par défaut (éléments visibles 8 s après le départ), avant-course télé (dernier plan), célébration, radio.
   Le jeu est interrogé en course rapide : premier circuit de la discipline, plus un circuit de l'autre type (ovale ou routier)
   quand la discipline court sur les deux. 8 s de course après le feu vert, pilote automatique.
   Verdicts : « conforme », « écart assumé » (différence connue, gardée pour une raison écrite dans la référence), « À CORRIGER ».
   Usage : node tools/harness/fiches.js [--disc=gp,stock] [--md=fiches.md] [--json=fiches.json]
   Code de sortie 1 s'il reste un point « À CORRIGER » ou une erreur de page. */
const L = require('./lib.js'), fs = require('fs');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const ONLY = arg('disc', ''), MD = arg('md', ''), JS = arg('json', ''), TOL = 5;

/* ---------- référence : règlements et usages réels (2025, sauf mention) ----------
   start : rolling (lancé) · standing (feux) · single (lancé deux par deux, karting) · flag (arrêté au drapeau)
   neut  : oval (neutralisation avec voiture de sécurité, sur tous les circuits) · road (jaune local, voiture de sécurité virtuelle,
           voiture de sécurité) · local (jaune local seulement, drapeau rouge si besoin)
   pen   : sec (pénalité en secondes) · drive (passage par les stands) · none (pas de pénalité de course)
   wk    : week-end ; q:two deux tours chronométrés, le meilleur compte (ovales américains, terre) · q:fast groupes puis Fast 12 et Fast 6
           (monoplaces américaines, sur circuit routier) · q:hp séance puis hyperpole (championnat du monde d'endurance) · q:ko Q1, Q2, Q3 ·
           q:grp groupes puis duels · q:sess une séance
   ok    : variantes acceptées comme « écart assumé », avec la raison ; okWk : la même chose pour le week-end */
const US_OVAL = { start: 'rolling', neut: 'oval', pen: 'drive', cel: 'lane', radio: 'spotter' };
const FIA_ROAD = { start: 'standing', neut: 'road', pen: 'sec', cel: 'podium', radio: 'engineer' };
const REF = {
  stock: Object.assign({}, US_OVAL, { refuel: 1, aids: ['stages'], wk: 'q:two race',
    src: 'Série reine américaine de stock-cars : départ lancé en double file ; neutralisation avec voiture de sécurité, y compris sur les circuits routiers (les jaunes locaux n\'y servent qu\'aux petits incidents) ; passage par les stands ; ravitaillement ; manches à points depuis 2017 ; « victory lane » ; observateur (spotter) à la radio.' }),
  truck: Object.assign({}, US_OVAL, { refuel: 1, aids: ['stages'], wk: 'q:two race', src: 'Série américaine des pick-up : mêmes règles que la série reine (manches à points, ravitaillement, observateur).' }),
  retro: Object.assign({}, US_OVAL, { refuel: 1, aids: [], no: ['stages'], wk: 'q:two race',
    src: 'Stock-cars des années 1970 : départ lancé, neutralisations, ravitaillement aux bidons de 11 gallons (règlement 1971), pas de manches à points (elles datent de 2017).' }),
  late: Object.assign({}, US_OVAL, { refuel: 0, aids: [], no: ['stages'], wk: 'q:two heats race', src: 'Late models sur asphalte : courses courtes sans arrêt prévu, départ lancé, neutralisations.' }),
  legends: Object.assign({}, US_OVAL, { refuel: 0, aids: [], no: ['stages'], wk: 'heats race', src: 'Legends cars : manches et finale courtes, départ lancé, pas d\'arrêt.' }),
  smod: Object.assign({}, US_OVAL, { refuel: 0, aids: [], no: ['stages'], wk: 'heats lcq race', src: 'Supermodifieds : manches, repêchage et finale, départ lancé, pas d\'arrêt.' }),
  dirt: Object.assign({}, US_OVAL, { refuel: 0, aids: [], no: ['stages'], wk: 'q:two heats lcq race', src: 'Modifieds sur terre : qualifications, manches, repêchage, finale ; départ lancé en double file ; neutralisations ; pas d\'arrêt.' }),
  sprint: Object.assign({}, US_OVAL, { refuel: 0, aids: [], no: ['stages'], wk: 'q:two heats lcq race', radio: 'oneway',
    src: 'Sprint cars sur terre : même programme ; radio d\'équipe interdite dans la principale série (récepteur à sens unique de la direction de course).' }),
  midget: Object.assign({}, US_OVAL, { refuel: 0, aids: [], no: ['stages'], wk: 'q:two heats lcq race', radio: 'oneway', src: 'Midgets sur terre : même programme que les sprint cars, radio à sens unique.' }),
  indy: Object.assign({}, US_OVAL, { refuel: 1, aids: [], no: ['stages', 'drs'], cel: 'bell', radio: 'spotter', wk: 'q:two race', okWk: { 'q:fast race': 'format des circuits routiers (groupes, Fast 12, Fast 6), gardé aussi sur ovale, où la vraie série chronomètre deux tours' },
    src: 'Monoplaces de la série américaine : départ lancé ; neutralisation complète (full course yellow) sur tous les circuits, sans voiture de sécurité virtuelle ; passage par les stands ; ravitaillement ; pas de manches à points ; observateur sur ovale.' }),
  gp: Object.assign({}, FIA_ROAD, { refuel: 0, aids: ['drs', 'twoComp', 'hybrid'], wk: 'q:ko race', hud: ['drsTag', 'feHud'],
    src: 'Grand Prix (règlement 2022-2025) : départ arrêté aux 5 feux ; jaunes locaux, voiture de sécurité virtuelle, voiture de sécurité ; pénalités de 5 et 10 s ; pas de ravitaillement depuis 2010 ; aileron mobile ; deux gommes sur le sec ; hybride ; qualifications Q1-Q2-Q3 ; podium.' }),
  freg: Object.assign({}, FIA_ROAD, { refuel: 0, aids: [], no: ['hybrid'], wk: 'q:sess sprint race', okWk: { 'q:ko sprint race': 'élimination Q1 · Q2 · Q3 télévisée au lieu d\'une séance unique : le même moment fort que la catégorie reine' },
    src: 'Formule régionale : départ arrêté, pénalités en secondes, pas de ravitaillement, course sprint à grille partiellement inversée.' }),
  fesp: Object.assign({}, FIA_ROAD, { refuel: 0, aids: ['drs', 'twoComp'], no: ['hybrid'], wk: 'q:sess sprint race', okWk: { 'q:time sprint race': 'une séance unique, comme la vraie' }, hud: ['drsTag'],
    src: 'Promotion à châssis unique (règlement de 2024) : départ arrêté, aileron mobile, pénalités en secondes, pas de ravitaillement ; sprint avec les dix premiers inversés, grande course avec un arrêt et deux gommes obligatoires.' }),
  fe: Object.assign({}, FIA_ROAD, { refuel: 0, aids: ['energy'], wk: 'q:grp race', okWk: { 'q:ko race': 'élimination Q1 · Q2 · Q3 télévisée au lieu des groupes puis des duels : même principe, les plus lents sortent à chaque étape' }, hud: ['feHud'],
    src: 'Formule électrique : départ arrêté ; jaunes, neutralisation complète (FCY) et voiture de sécurité ; pénalités en secondes ; pas de ravitaillement, gestion de l\'énergie, mode attaque ; qualifications en groupes puis duels.' }),
  gt: Object.assign({}, FIA_ROAD, { start: 'standing', ok: { start: { rolling: 'départ lancé des courses d\'endurance GT' } }, pen: 'drive', refuel: 1, aids: [], no: ['drs'], wk: 'q:sess race', okWk: { 'q:hp race': 'hyperpole des grandes courses d\'endurance, reprise à toutes les manches' },
    src: 'GT de course (GT3) : départ arrêté en course sprint (série européenne « Sprint », championnat allemand), lancé en endurance ; jaunes, zone lente ou voiture de sécurité ; passage par les stands ; arrêt avec ravitaillement et changement de pilote.' }),
  proto: Object.assign({}, FIA_ROAD, { start: 'rolling', pen: 'drive', refuel: 1, aids: ['relay', 'multi'], wk: 'q:sess race', okWk: { 'q:hp race': 'hyperpole des grandes courses d\'endurance, reprise à toutes les manches' },
    src: 'Endurance (prototypes LMP2) : départ lancé derrière le leader ; jaunes, neutralisation complète (FCY), voiture de sécurité ; passage par les stands ; ravitaillement ; relais de pilotes ; plateau multi-classes (drapeaux bleus).' }),
  hyper: Object.assign({}, FIA_ROAD, { start: 'rolling', pen: 'drive', refuel: 1, aids: ['hybrid', 'relay'], wk: 'q:hp race',
    src: 'Hypercars du championnat du monde d\'endurance : départ lancé (feux verts au bout du tour de formation) ; jaunes, FCY, voiture de sécurité ; passage par les stands ; ravitaillement ; relais de pilotes ; hybride.' }),
  kart: { start: 'standing', ok: { start: { single: 'le jeu suit le départ lancé deux par deux des catégories à prise directe ; la catégorie à boîte de la fiche REAL part arrêtée' } }, neut: 'local', pen: 'sec', refuel: 0, aids: [], no: ['drs', 'stages'], cel: 'podium', radio: 'none', wk: 'q:sess heats prefinal race', okWk: { 'q:time heats prefinal race': 'une séance unique chronométrée, comme la vraie', 'q:ko heats prefinal race': 'élimination Q1 · Q2 · Q3 télévisée au lieu d\'une séance chronométrée par groupes : l\'apprentissage du format commence au karting' },
    src: 'Karting (catégorie à boîte KZ) : départ arrêté aux feux ; drapeaux locaux, drapeau rouge ; pénalités en secondes (pas de voie des stands) ; pas d\'arrêt ; radio interdite ; manches, préfinale, finale ; podium.' },
  tour: Object.assign({}, FIA_ROAD, { refuel: 0, aids: [], no: ['drs', 'hybrid', 'stages'], wk: 'q:ko sprint race',
    src: 'Voitures de tourisme (2 litres turbo, règlement mondial) : départ arrêté aux feux ; deux courses par week-end, une grille sur les deux avec les dix premiers inversés ; qualifications à élimination ; pas d\'arrêt ni de ravitaillement ; barème 25-20-16-13-11-10… ; podium.' }),
  heavy: Object.assign({}, FIA_ROAD, { start: 'rolling', refuel: 0, aids: [], no: ['drs', 'hybrid', 'stages'], wk: 'q:ko sprint race',
    src: 'Championnat d\'Europe de courses de camions (règlement sportif 2025) : départ lancé ; qualifications en trois parties ; points 20-15-12-10-8-6-4-3-2-1, puis 10 à 1 dans la course dont les huit premiers partent à l\'envers ; vitesse limitée à 160 km/h, 5 300 kg au moins ; ni arrêt ni ravitaillement ; podium.' }),
  mower: { start: 'flag', neut: 'local', pen: 'sec', refuel: 0, aids: [], cel: 'hay', radio: 'none', wk: 'heats race', src: 'Tondeuses de course : départ au drapeau, drapeaux locaux, pas d\'arrêt ni de radio ; manches et finale.' },
  derby: { start: 'flag', neut: 'local', pen: 'none', refuel: 0, aids: ['survive'], cel: 'wreck', radio: 'none', hud: ['lapNo'], wk: 'survival race', src: 'Derby de démolition : départ au signal, dernier véhicule en état de rouler gagnant, pas de pénalité de course ni de radio.' },
  monster: { start: 'flag', ok: { start: { flag: 'les courses en duel partent aux feux de type « sapin » ; le jeu garde le drapeau' } }, neut: 'local', pen: 'sec', refuel: 0, aids: [], cel: 'crush', radio: 'none', wk: 'heats race freestyle',
    src: 'Camions monstres : courses en duel ou en peloton, puis libre (freestyle) ; drapeaux locaux ; pas d\'arrêt ni de radio d\'équipe.' },
  rx: { start: 'standing', neut: 'local', pen: 'sec', refuel: 0, aids: ['joker'], cel: 'podium', radio: 'engineer', wk: 'heats prefinal race',
    src: 'Rallycross : départ arrêté aux feux, tour joker obligatoire, drapeaux locaux et drapeau rouge, pénalités en secondes, pas d\'arrêt ; manches, demi-finales, finale ; podium.' },
  drift: { start: 'standing', neut: 'local', pen: 'none', refuel: 0, aids: ['score'], cel: 'podium', radio: 'engineer', ok: { radio: { spotter: 'sur un tracé en forme d\'ovale, l\'observateur annonce la voiture d\'à côté pendant le tandem' } }, hud: ['driftHud'], wk: 'dq duels',
    src: 'Drift : passages notés par des juges, qualifications seul, puis duels en tandem depuis l\'arrêt ; pas de pénalité de course ; podium.' }
};
const START_TXT = { rolling: 'lancé', standing: 'arrêté (feux)', single: 'lancé deux par deux', flag: 'arrêté (drapeau)', formation: 'arrêté, tour de formation', rollform: 'lancé, tour de formation', grid: 'grille' };
const NEUT_TXT = { oval: 'neutralisation et voiture de sécurité', road: 'jaune local, voiture de sécurité virtuelle, voiture de sécurité', local: 'jaune local' };
const PEN_TXT = { sec: 'en secondes', drive: 'passage par les stands', none: 'aucune' };
const RADIO_TXT = { spotter: 'observateur d\'ovale (trois de front, intérieur, extérieur)', engineer: 'ingénieur (gauche, droite, écarts)', none: 'pas de radio', oneway: 'radio à sens unique' };
const AID_TXT = { drs: 'aileron mobile', twoComp: 'deux gommes', hybrid: 'hybride', energy: 'énergie et mode attaque', relay: 'relais de pilotes', multi: 'multi-classes', joker: 'tour joker', stages: 'manches à points', score: 'score de drift', survive: 'survivants' };

(async () => {
  const br = await L.browser(), storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 }, opt: { quality: 1, qv: 3, formation: 0, phys: 0, tvintro: 1 } }) };
  const { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage });
  const discs = await page.evaluate((only) => NASDES.DISCIPLINES.map((d) => d.id).filter((d) => !only || only.split(',').includes(d)), ONLY);
  const all = [];
  for (const d of discs) {
    /* circuits : le premier, plus le premier de l'autre type (ovale ou routier) */
    const tracks = await page.evaluate((d) => {
      const road = (t) => { const def = TRACKS[t]; return !!(def && def.segs && def.segs.some((s) => s[0] === 'A' && s[1] < 0)) && !(def.bankDeg > 0); };
      const ts = DISC[d].tracks.filter((t) => TRACKS[t]); const a = ts[0], b = ts.find((t) => road(t) !== road(a));
      return b ? [a, b] : [a];
    }, d);
    const runs = [];
    for (const tid of tracks) {
      const e0 = errs.length;
      const r = await page.evaluate(([d, tid]) => {
        const N = NASDES, G = N.Game, AI = N.AI, D = DISC[d];
        try {
          G.raceDiscId = d; G.trackOverride = tid; G.player._autoOn = false; G.startRace(7);
          G.player._autoOn = true; AI.make(G.player, G.rng, 0, false); const auto = (c, dt) => { if (!c.ai) AI.make(c, G.rng, 0, false); return AI.control(c, dt, G); }; G.player.ctrl = auto; G.playerCtrl = auto;          // sortie des stands : le jeu rend la main au joueur (ai = null), on la reprend
          Tele.want(G); const intro = Tele.intro ? Tele.intro.S.map((s) => s[2]) : null;          // avant-course télé, comme au lancement depuis le menu (beginRace)
          const lastShot = intro ? intro[intro.length - 1] : '';          // plans de l'avant-course télé (15zzh-tele.js), lus dans le jeu
          if (Tele.on) Tele.skip();
          let radio = 0;
          const rd = document.getElementById('radio'), seen = () => { if (rd && rd.getClientRects().length && rd.textContent.trim()) radio++; };
          for (let i = 0; i < 60 * 60 && !(G.race.state === 'green' && G.race.t > 3 && !G.race.rolling); i++) { G.update(1 / 60); if (i % 60 === 0) { G.render(); seen(); } }
          const t0 = G.race.t;
          for (let i = 0; i < 60 * 8; i++) { G.update(1 / 60); if (i % 30 === 0) { G.render(); seen(); } }
          G.render();
          const vis = (e) => { if (!e || !e.getClientRects().length) return false; const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05 && !e.hidden; };
          const hud = [];
          for (const e of document.querySelectorAll('#hud [id], body > [id]')) if (vis(e) && !e.closest('#title,#quick,#hub,#careers,#newc,#season,#setup,#touch,#toast,#help') && !['stage', 'hud', 'touch', 'toast', 'help', 'hudFree', 'banner', 'radio'].includes(e.id)) hud.push(e.id);
          /* maquette 3D : boîte englobante des pièces visibles, voiture remise droite le temps de la mesure */
          const p = G.player, rot = p.group.rotation.clone(), box = new THREE.Box3(), sz = new THREE.Vector3();
          p.group.rotation.set(0, 0, 0); p.pivot.rotation.set(0, 0, 0); p.pivot.position.set(0, 0, 0); p.group.updateMatrixWorld(true);          // caisse penchée en virage : 10 cm de trop
          const v3 = new THREE.Vector3();          // rétroviseurs (pièces 3 et 4 du découpage, 05c-bodies.js) exclus : la largeur des fiches est hors rétroviseurs
          p.group.traverse((o) => {
            if (!o.isMesh || !o.visible || !o.geometry) return; const pa = o.geometry.attributes.position, part = o.geometry.userData.part;
            if (!part) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); return; }
            for (let i = 0; i < pa.count; i++) if (part[i] !== 3 && part[i] !== 4) box.expandByPoint(v3.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld));
          });
          box.getSize(sz); p.group.rotation.copy(rot); p.group.updateMatrixWorld(true);
          return {
            tid, start: G.startMode, neut: Incidents.group(G), pits: !(CFG.pit.none || !CFG.pit.K), sec: typeof Rules !== 'undefined' && !!Rules.PEN, derby: !!G.derby, refuel: REFUEL_DISC.has(d),
            aids: { drs: !!D.drs, twoComp: !!D.twoComp, hybrid: HYBRID.has(d), energy: !!D.energy, relay: !!D.relay, multi: !!D.multi, joker: !!D.joker, stages: !!Rules.stageSeries(G), score: D.scoring === 'drift', survive: !!G.derby },
            field: G.cars.filter((c) => !c.absent).length, laps: G.race.laps, wk: Weekend.program(d, 0, 12).map((s) => s.k + (s.f ? ':' + s.f : '')).join(' '), sprintWk: !!Weekend.fmtOf(d).sprint,
            body: D.body, boxL: +(2 * p.hl).toFixed(2), boxW: +(2 * p.hw).toFixed(2), modL: +sz.z.toFixed(2), modW: +sz.x.toFixed(2), mass: Math.round(p.mass),
            hud, intro, lastShot, cel: ((f) => (!f ? 'aucune' : { vase: 'bell', parechocs: 'wreck', nain: 'hay', masse: 'crush', geant: 'lane' }[f.prix] || (/K\.(allee|bordovale)\(/.test(String(f.decor)) ? 'lane' : 'podium')))(ARRIVEES[d]),          // lu dans la vraie fiche d'arrivée (js/15zf*-arrivees-*.js)
            radioType: RADIO_NONE.has(d) ? 'none' : RADIO_ONEWAY.has(d) ? 'oneway' : Line.ovalish() ? 'spotter' : 'engineer', radioSeen: radio,
            state: G.race.state, t: +(G.race.t - t0).toFixed(1)
          };
        } catch (e) { return { tid, err: String(e && e.stack || e).split('\n').slice(0, 3).join(' | ') }; }
      }, [d, tid]);
      r.pageErrs = errs.slice(e0); runs.push(r);
    }
    /* performances en mode Réaliste : fiche REAL contre le calcul du jeu (mi-course) */
    const perf = await page.evaluate((d) => { const R = REAL[d], g = Real.gameSheet(d, true); return R && g ? { ref: R.ref, L: R.L, l: R.l, m: R.m, v: [R.v, g.v], acc: [R.acc[1], g.acc], brk: [R.brk[1], g.brk], g: [R.g, g.g] } : null; }, d);
    all.push({ d, runs, perf });
    const r0 = runs[0];
    console.log(d + ' · ' + runs.map((r) => r.tid + (r.err ? ' ERREUR ' + r.err : ' ' + r.start + '/' + r.neut)).join(' · '));
  }

  /* ---------- verdicts ---------- */
  let todo = 0, assumed = 0, okN = 0; const md = [];
  const V = (st) => { if (st === 'ok') { okN++; return 'conforme'; } if (st === 'assumed') { assumed++; return 'écart assumé'; } todo++; return '**À CORRIGER**'; };
  const pct = (g, r) => (r ? (g / r - 1) * 100 : 0);
  md.push('# Fiches de vérification des 25 disciplines', '', 'Sortie de `tools/harness/fiches.js` (refonte R14). Chaque fiche compare ce que fait le jeu en course rapide (8 s après le départ, pilote automatique) à la référence écrite dans le banc, tirée des règlements publics. Performances : mode Réaliste, réservoir à moitié plein, tolérance ±' + TOL + ' %.', '');
  for (const { d, runs, perf } of all) {
    const R = REF[d], r = runs[0], rows = [];
    if (!R) { md.push('## ' + d, '', 'Pas de référence dans le banc.', ''); todo++; continue; }
    if (r.err) { md.push('## ' + d, '', 'Erreur : ' + r.err, ''); todo++; continue; }
    const row = (k, game, ref, st, note) => rows.push('| ' + k + ' | ' + game + ' | ' + ref + ' | ' + V(st) + (note ? ' : ' + note : '') + ' |');
    /* règlement */
    const okStart = r.start === R.start || (r.start === 'rollform' && R.start === 'rolling') || (r.start === 'formation' && R.start === 'standing');
    const altStart = R.ok && R.ok.start && R.ok.start[r.start];
    row('Départ', START_TXT[r.start] || r.start, START_TXT[R.start], okStart ? 'ok' : altStart ? 'assumed' : 'todo', !okStart && altStart ? altStart : '');
    for (const q of runs) row('Neutralisations (' + q.tid + ')', NEUT_TXT[q.neut] || q.neut, NEUT_TXT[R.neut], q.neut === R.neut ? 'ok' : 'todo');
    const pen = r.derby || r.aids.score ? 'none' : r.sec ? 'sec' : 'drive';
    /* audit 8 (lot E) : un seul barème gradué pour toutes les catégories (5 ou 10 s pour une faute légère, passage par les stands puis
       stop-and-go pour les contacts répétés et les relais en retard) : là où le règlement réel passe surtout par les stands, écart assumé */
    const penAlt = pen === 'sec' && R.pen === 'drive';
    row('Pénalités', PEN_TXT[pen] + (pen === 'drive' && !r.pits ? ' (pas de voie des stands sur ' + r.tid + ')' : ''), PEN_TXT[R.pen], pen === R.pen || (R.pen === 'none' && pen === 'drive' && r.aids.score) ? 'ok' : penAlt ? 'assumed' : 'todo', penAlt ? 'barème gradué de toutes les catégories (audit 8, lot E) : 5 ou 10 s pour une faute légère, passage par les stands puis stop-and-go pour les contacts répétés' : '');
    row('Ravitaillement', r.refuel ? 'oui' : 'non', R.refuel ? 'oui' : 'non', !!r.refuel === !!R.refuel ? 'ok' : 'todo');
    const has = Object.keys(r.aids).filter((k) => r.aids[k]), need = R.aids || [], no = R.no || [];
    const miss = need.filter((k) => !r.aids[k]), extra = no.filter((k) => r.aids[k]);
    row('Règles propres', has.map((k) => AID_TXT[k]).join(', ') || 'aucune', need.map((k) => AID_TXT[k]).join(', ') || 'aucune', miss.length || extra.length ? 'todo' : 'ok', [miss.length ? 'manque ' + miss.map((k) => AID_TXT[k]).join(', ') : '', extra.length ? 'en trop : ' + extra.map((k) => AID_TXT[k]).join(', ') : ''].filter(Boolean).join(' ; '));
    /* format du week-end */
    const altWk = R.okWk && R.okWk[r.wk];          // audit 8 (lot I) : les références suivent les formats de qualification par série (séance télévisée)
    row('Week-end (manche normale)', '`' + r.wk + '`' + (r.sprintWk ? ' ; une manche sprint sur quatre' : ''), '`' + R.wk + '`', r.wk === R.wk ? 'ok' : altWk ? 'assumed' : 'todo', r.wk !== R.wk && altWk ? altWk : '');
    /* voiture */
    if (perf) {
      const dL = pct(r.boxL, perf.L), dW = pct(r.boxW, perf.l), mL = pct(r.modL, perf.L), mW = pct(r.modW, perf.l);
      row('Silhouette, boîte de collision', r.body + ' · ' + r.boxL + ' × ' + r.boxW + ' m', perf.L + ' × ' + perf.l + ' m', Math.abs(dL) <= TOL && Math.abs(dW) <= TOL ? 'ok' : 'todo', 'écarts ' + dL.toFixed(1) + ' % et ' + dW.toFixed(1) + ' %');
      row('Silhouette, maquette 3D', r.modL + ' × ' + r.modW + ' m', perf.L + ' × ' + perf.l + ' m', Math.abs(mL) <= TOL + 3 && Math.abs(mW) <= TOL + 3 ? 'ok' : 'todo', 'écarts ' + mL.toFixed(1) + ' % et ' + mW.toFixed(1) + ' % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs)');
      const P = [['vitesse maxi', perf.v, 'km/h'], ['accélération', perf.acc, 's'], ['freinage', perf.brk, 'm'], ['adhérence', perf.g, 'g']].map(([n, [ref, g], u]) => [n, ref, g, pct(g, ref), u]);
      const worst = P.reduce((a, b) => (Math.abs(b[3]) > Math.abs(a[3]) ? b : a));
      row('Performances (Réaliste)', P.map(([n, ref, g, e, u]) => n + ' ' + (+g.toFixed(u === 'g' ? 2 : 1)) + ' ' + u + ' (' + (e >= 0 ? '+' : '') + e.toFixed(1) + ' %)').join(' · '), perf.ref, Math.abs(worst[3]) <= TOL ? 'ok' : 'todo');
    }
    /* affichage, avant-course, célébration, radio */
    const needHud = R.hud || [], missHud = needHud.filter((h) => !r.hud.includes(h));
    row('Affichage par défaut', r.hud.filter((h) => !['left', 'right', 'lapBox', 'rpm', 'rpmFill', 'dmgFill', 'tireFill', 'surf', 'pitLine', 'money', 'spdSide', 'spdUnit', 'posN', 'posT', 'lapCur', 'lapLast', 'lapBest', 'gapA', 'gapB', 'dmgPct', 'tirePct', 'spdBox', 'gearN'].includes(h)).join(', '), needHud.length ? 'en plus du commun : ' + needHud.join(', ') : 'commun', missHud.length ? 'todo' : 'ok', missHud.length ? 'manque ' + missHud.join(', ') : '');
    const wantEng = R.start === 'rolling' && R.neut === 'oval';          // séries américaines : « start your engines »
    for (const q of runs) row('Avant-course (' + q.tid + ')', (q.intro ? q.intro.join(' → ') : 'pas d\'avant-course') + ' · dernier plan : ' + (q.lastShot === 'eng' ? 'moteurs' : q.lastShot === 'me' ? 'ton départ' : '—'), wantEng ? 'moteurs (« start your engines »)' : 'ton départ', (q.lastShot === 'eng') === wantEng ? 'ok' : wantEng ? 'assumed' : 'todo', (q.lastShot === 'eng') !== wantEng && wantEng ? 'le plan « moteurs » n\'est joué que sur ovale' : '');
    row('Célébration', r.cel, R.cel, r.cel === R.cel ? 'ok' : 'todo');
    for (const q of runs) {
      const rt = q.radioType, want = R.radio;
      const alt = R.ok && R.ok.radio && R.ok.radio[rt];
      const st = rt === want || (want === 'spotter' && rt === 'engineer') ? 'ok' : (want === 'none' || want === 'oneway') && rt !== 'none' ? 'assumed' : alt ? 'assumed' : 'todo';
      const note = st === 'assumed' ? alt || 'la radio du jeu est une aide (réglable de Silencieux à Complet)' : rt !== want ? 'hors ovale, les observateurs postés autour du circuit annoncent les voitures à gauche, à droite et les écarts, comme l\'ingénieur du jeu' : '';
      row('Radio (' + q.tid + ')', RADIO_TXT[rt] + (q.radioSeen ? ', ' + q.radioSeen + ' messages vus' : ''), RADIO_TXT[want], st, note);
    }
    md.push('## ' + d + ' · ' + r.body, '', R.src, '', '| Point | Dans le jeu | Référence | Verdict |', '|---|---|---|---|', ...rows, '');
    const bad = runs.flatMap((q) => q.pageErrs || []); if (bad.length) { md.push('Erreurs de page : ' + bad.slice(0, 3).join(' · '), ''); todo++; }
  }
  const sum = 'Bilan : ' + okN + ' points conformes, ' + assumed + ' écarts assumés, ' + todo + ' à corriger · erreurs de page : ' + errs.length;
  md.splice(3, 0, sum, '');
  console.log('\n' + sum);
  for (const l of md) if (/À CORRIGER/.test(l)) console.log(l);
  if (MD) fs.writeFileSync(MD, md.join('\n') + '\n');
  if (JS) fs.writeFileSync(JS, JSON.stringify(all, null, 1));
  await br.close(); L.close();
  process.exit(todo || errs.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

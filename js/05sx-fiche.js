'use strict';
/* =====================================================================
   5sx. LA FICHE COMMUNE DES VOITURES (docs/FICHE-VOITURES.md, grande refonte 1.5)
   Une voiture est décrite par des données, jamais par du code à part. La même fiche pour toutes les catégories :
     - ses modèles, chacun avec un point fort et un point faible, et ses voitures secrètes : MODELES (05s-modeles.js) ;
     - ses époques : EPOQUES (05y-epoques.js), et leurs carrosseries : ERA_BODIES (05xa-epoques-fermees.js, 05xb-epoques-tourisme.js) ;
     - ses pièces qui s'arrachent et sa personnalisation : communes, rien à écrire (05b-mech.js, 15q-custom.js).
   Ici : ce que le point fort et le point faible changent vraiment au volant, les phrases qui les disent, et les défis cachés.
   Les deux se compensent sur un tour moyen : le choix est affaire de goût et de circuit. Une voiture secrète n'est jamais plus rapide.
   ===================================================================== */
const Fiche = (() => {
  /* n, t : nom et texte ; les quatre premiers axes sont ceux des écuries (13j-concepts.js), mesurés catégorie par catégorie */
  const AX = { v: null, hs: null, ls: null, tr: null, pneu: { n: 'Pneus', t: 'sur l\'usure des pneus' }, sol: { n: 'Solidité', t: 'dans les chocs' } };
  const PACE = ['v', 'hs', 'ls', 'tr'], STEP = 2;          // crans d'un point fort (un cran ≈ 0,5 % du tour) : deux fois la qualité d'une écurie, ça se sent
  const SOFT = { drift: 1 };          // la glisse se règle au plus fin : un seul cran
  /* défis à conditions égales (contre-la-montre, défi du jour, défi d'un ami…) : la même voiture pour tous, quelle que soit sa carrosserie */
  const on = (G) => !G.special || G.special.id === 'duo';
  const of = (car) => { const m = Modeles.get(car.kind, car.mdl); return m && m.fort ? m : null; };

  /* après la discipline et l'écurie : car.P est prêt (Game.startRace, applyUpgrades) */
  function apply(car, G, disc) {
    const m = car.P && on(G) ? of(car) : null; if (m) pose(car.P, m, disc);
  }
  function pose(P, m, disc) {
    const n = SOFT[disc] || STEP, s = { v: 0, hs: 0, ls: 0, tr: 0 };
    if (PACE.includes(m.fort)) s[m.fort] = n; if (PACE.includes(m.faible)) s[m.faible] = -n;
    Concept.applySteps(P, s, disc);
    for (const [k, g] of [[m.fort, 1], [m.faible, -1]]) feel(P, k, g);
  }
  /* ce qu'on sent dans les mains, en plus des chiffres. g : 1 point fort, −1 point faible */
  function feel(P, k, g) {
    if (k === 'ls') { P.tau *= 1 - 0.16 * g; P.yaw = clamp(P.yaw * (1 + 0.07 * g), 0.65, 1.35); }          // vive, ou lente à se placer
    else if (k === 'tr') P.pwr = Math.max(0, (P.pwr || 0) * (1 - 0.5 * g) + (g < 0 ? 0.025 : 0));          // elle motrice, ou elle patine
    else if (k === 'hs') P.drop *= 1 - 0.14 * g;          // stable, ou elle décroche net
    else if (k === 'pneu') { P.wear *= 1 - 0.28 * g; P.drop *= 1 - 0.1 * g; }
    else if (k === 'sol') { P.armor *= 1 - 0.32 * g; P.kerb *= 1 - 0.4 * g; }          // armor : part des dégâts reçus
  }

  const name = (k, disc) => (AX[k] ? T(AX[k].n) : Concept.axName(k, disc));
  const text = (k, disc) => (AX[k] ? T(AX[k].t) : Concept.axText(k, disc));
  const chips = (m, disc) => (m && m.fort ? '<span class="cpt"><b class="cptp">+ ' + escH(name(m.fort, disc)) + '</b> <b class="cptm">− ' + escH(name(m.faible, disc)) + '</b></span>' : '');
  const phrase = (m, disc) => (m && m.fort ? T('Forte {a}, faible {b}.', { a: text(m.fort, disc), b: text(m.faible, disc) }) : '');

  /* toute la fiche d'une catégorie, lue dans les données : ce que montrent les écrans et ce que contrôle le banc (tools/harness/fiche.js) */
  function cat(id) {
    const D = DISC[CAT[id].disc], kind = D.body || 'stock', L = Modeles.list(kind) || [], B = (typeof ERA_BODIES !== 'undefined' && ERA_BODIES[kind]) || [];
    return { id, kind, disc: D.id, models: L.filter((m) => !m.secret), secrets: L.filter((m) => m.secret), eras: Epoques.has(D.id) ? Epoques.list(D.id).map((e) => ({ id: e.id, name: e.name, models: e.drive ? B.filter((b) => b.id === e.id) : L.filter((m) => !m.secret) })) : [] };
  }

  /* ---------- voitures secrètes ---------- */
  const secrets = () => { const o = []; for (const k in MODELES) MODELES[k].forEach((m, i) => { if (m.secret) o.push({ kind: k, i, m, id: m.secret.id }); }); return o; };
  const sane = (o) => { const r = {}; if (o && typeof o === 'object') for (const x of secrets()) if (o[x.id]) r[x.id] = 1; return r; };
  /* fin de course (Progres.settle) : la course vient-elle de réussir un défi caché ? Rend les voitures gagnées */
  function found(G, cat) {
    const m = G.root.meta, p = G.player, r = G.report, won = []; if (!cat || !CAT[cat]) return won;
    const kind = DISC[CAT[cat].disc].body || 'stock', out = !!r.out || !!p.dsq, n = G.cars.filter((c) => !c.absent).length;
    const x = { rank: out ? 0 : r.rank | 0, n, wet: (G.maxWet || 0) > 0.35, night: !!Night.on, dmg: p.dmg || 0, passes: G.passes || 0, start: G.startRank | 0, laps: G.race.laps | 0 };
    for (const s of secrets()) if (s.kind === kind && !(m.sec && m.sec[s.id]) && s.m.secret.test(x)) { (m.sec || (m.sec = {}))[s.id] = 1; won.push(s.m.name); }
    return won;
  }
  return { AX, STEP, on, of, apply, pose, name, text, chips, phrase, cat, secrets, sane, found };
})();
Object.assign(I18N.en, {
  'Pneus': 'Tyres', 'sur l\'usure des pneus': 'on tyre wear', 'Solidité': 'Toughness', 'dans les chocs': 'in contact', 'Forte {a}, faible {b}.': 'Strong {a}, weak {b}.',
  '{n} cylindres en ligne': 'inline-{n}', '5 cylindres': '5-cylinder', 'Voiture secrète': 'Secret car', 'Voiture secrète trouvée : {n}': 'Secret car found: {n}'
});
/* voitures de tourisme : modèles, secrètes et époques */
Object.assign(I18N.en, {
  'Le grand coupé au nez de requin, un aileron partout où il y avait de la place.': 'The big shark-nosed coupé, with a wing wherever there was room.', 'Petite, légère, toujours sur trois roues dans les virages.': 'Small, light, always on three wheels in corners.',
  'Basse et lisse, elle garde sa vitesse partout.': 'Low and smooth, it keeps its speed everywhere.', 'Une berline de famille tout en angles, qui bondit hors des virages.': 'A boxy family saloon that leaps out of corners.',
  'Un break : long toit, poupe droite. Cinq cylindres sous le capot.': 'An estate car: long roof, upright tail, five cylinders up front.', 'Un gros coupé au capot long, V8 à l\'avant.': 'A big long-bonnet coupé, V8 up front.',
  'La fourgonnette du boulanger. Le pain tient bon.': 'The baker\'s van. The loaf holds on tight.', 'Un taxi tout rond, damier sur les flancs, lanterne allumée.': 'A round old taxi, chequers on its sides, roof light on.',
  'Le boulanger livre par tous les temps, et jamais une tarte abîmée.': 'The baker delivers in any weather, and never spoils a tart.', 'La nuit, il part du fond de la file et il dépose tout le monde.': 'At night, he starts at the back of the queue and drops everyone off.',
  'Années 70': '1970s', 'Années 90': '1990s', 'Aujourd\'hui': 'Today', 'Ailes élargies': 'Wide arches', 'Super tourisme': 'Super touring', 'Turbo et slicks': 'Turbo and slicks',
  'De vraies voitures de route, allégées et élargies. Elles penchent, elles glissent, elles amusent.': 'Real road cars, lightened and widened. They lean, they slide, they are fun.',
  'Deux litres sans turbo qui hurlent, des berlines au ras du sol : précises et nerveuses.': 'Screaming two-litre engines without a turbo in saloons close to the ground: precise and edgy.',
  'Un moteur turbo, de gros slicks et un grand aileron : les portières se touchent, tout le monde se suit.': 'A turbo engine, big slicks and a large wing: door to door, nose to tail.'
});

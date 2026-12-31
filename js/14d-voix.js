'use strict';
/* =====================================================================
   VOIX ENREGISTRÉES : l'ingénieur (Sam) et les deux commentateurs (Marc et Julie)
   - les phrases sont dites à l'avance par une voix de synthèse neuronale libre (tools/voix, docs/VOIX.md) et rangées dans voix/ :
     voix/fr.json et voix/en.json donnent, pour chaque phrase, sa place dans un paquet ; un paquet = des petits MP3 mis bout à bout ;
   - Dire : ce qu'on entend pour un message. Une phrase sans nombre ni nom est dite telle quelle ; les autres ont leur version parlée
     (SAY), avec des nombres arrondis et des phrases entières : jamais de mots collés les uns aux autres ;
   - un nom inconnu (pilote renommé, joueur en ligne) : la phrase générale est dite à la place, jamais un nom massacré ;
   - Voix : charge les paquets, décode à la demande et joue. L'ingénieur passe par un filtre de radio.
   ===================================================================== */
const Dire = (() => {
  /* nombres en toutes lettres : la voix les lit sans se tromper */
  const U = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
  const D = { 20: 'vingt', 30: 'trente', 40: 'quarante', 50: 'cinquante', 60: 'soixante' };
  const fr = (n) => { if (n < 17) return U[n]; if (n < 20) return 'dix-' + U[n - 10]; if (n >= 100) return 'cent'; if (n >= 80) return 'quatre-vingt' + (n === 80 ? 's' : '-' + fr(n - 80)); if (n >= 70) return 'soixante' + (n === 71 ? ' et onze' : '-' + fr(n - 60)); const d = n - n % 10; return D[d] + (n === d ? '' : n - d === 1 ? ' et un' : '-' + U[n - d]); };
  const EU = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const ED = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const en = (n) => (n < 20 ? EU[n] : n >= 100 ? 'one hundred' : ED[(n / 10) | 0] + (n % 10 ? '-' + EU[n % 10] : ''));
  const ord = (n) => { if (n === 1) return 'premier'; const w = fr(n); return w.replace(/quatre$/, 'quatr').replace(/cinq$/, 'cinqu').replace(/neuf$/, 'neuv').replace(/e$/, '') + 'ième'; };
  const word = (lang, k, n) => (lang === 'en' ? (k === 'p' ? 'P ' + en(n) : en(n)) : k === 'p' ? ord(n) : fr(n));
  const range = (a, b) => { const o = []; for (let i = a; i <= b; i++) o.push(i); return o; };
  /* une phrase parlée : [français, anglais, valeurs de {n} ou {p} (p : une place, « troisième »)]. {a} : un nom de pilote */
  const LAPS = range(2, 60), POS = range(2, 40), GAP = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 40, 50, 60];
  const L = {
    /* ingénieur */
    pos: ['Tu es {p}.', 'That\'s {p}.', POS], posLead: ['Tu mènes la course.', 'You\'re leading the race.'],
    aTight: ['La voiture de devant est juste là, tu es dans ses roues.', 'The car ahead is right there, you\'re right on their gearbox.'], aGap: ['Devant, il a {n} secondes d\'avance.', 'The car ahead is {n} seconds up the road.', GAP.slice(1)], aOne: ['Devant, il a une seconde d\'avance.', 'The car ahead is one second up the road.'], aFar: ['Devant, ils sont loin.', 'The car ahead is a long way up the road.'],
    bTight: ['Derrière, il est dans tes roues, attention.', 'The car behind is all over you, watch out.'], bGap: ['Derrière, tu as {n} secondes de marge.', 'You have {n} seconds on the car behind.', GAP.slice(1)], bOne: ['Derrière, tu as une seconde de marge.', 'You have one second on the car behind.'], bFar: ['Derrière, tu es tranquille.', 'You\'re all clear behind.'],
    gain: ['Joli dépassement ! Tu es {p}.', 'Nice move! You\'re {p}.', POS], fin: ['Course terminée, tu finis {p}. On regardera tout ça ensemble.', 'That\'s the race, you finish {p}. We\'ll go through it together.', POS], fin0: ['Course terminée. On regardera tout ça ensemble.', 'That\'s the race. We\'ll go through it together.'],
    fuelLow: ['Il te reste {n} tours d\'essence. Pense à t\'arrêter.', 'You have {n} laps of fuel left. Think about the pits.', [2, 3]], fuelLow1: ['Il te reste à peine un tour d\'essence. Il faut rentrer.', 'You have barely one lap of fuel left. You need to box.'],
    tyres: ['Tes pneus sont bien usés. Un arrêt ferait du bien.', 'Your tyres are well worn. A stop would help.'], fastLap: ['Meilleur tour de la course ! Superbe.', 'Fastest lap of the race! Superb.'],
    dmg1: ['La voiture est abîmée. Ménage-la un peu.', 'The car\'s damaged. Look after it.'], heat: ['Le moteur chauffe. Sors de l\'aspiration pour le refroidir.', 'The engine\'s getting hot. Pull out of the slipstream to cool it.'],
    rivalA: ['Ton rival est juste devant. Va le chercher.', 'Your rival is right ahead. Go and get them.'], rivalB: ['Ton rival est juste derrière. Ferme la porte.', 'Your rival is right behind. Close the door.'],
    mateBy: ['Ton coéquipier vient de te passer. Reprends-lui la place !', 'Your team-mate just got past. Take it back!'], mateGone: ['Tu passes ton coéquipier. Bien joué !', 'You\'re past your team-mate. Nicely done!'],
    stage: ['La manche est terminée. Bien, on continue.', 'That\'s the end of the stage. Good, keep going.'],
    fuelSave: ['Carburant juste. Lève le pied avant les freinages.', 'Fuel is tight. Lift off before the braking zones.'],
    penSec: ['On prend {n} secondes de pénalité. On les fera au prochain arrêt.', 'We have a {n} second penalty. We\'ll serve it at the next stop.', [5, 10, 15, 20, 30]], penFin: ['On prend {n} secondes de pénalité, ajoutées à l\'arrivée.', 'We have a {n} second penalty, added at the finish.', [5, 10, 15, 20, 30]], pen0: ['On a une pénalité de temps.', 'We have a time penalty.'],
    wreckL: ['Accident devant ! Voiture arrêtée à gauche.', 'Crash ahead! Car stopped on the left.'], wreckR: ['Accident devant ! Voiture arrêtée à droite.', 'Crash ahead! Car stopped on the right.'], wreckM: ['Accident devant ! Voiture arrêtée au milieu de la piste.', 'Crash ahead! Car stopped in the middle of the track.'],
    blue: ['Drapeau bleu, laisse passer.', 'Blue flag, let them through.'], pitWin: ['La fenêtre d\'arrêt est ouverte. On vise le tour {n}.', 'The pit window is open. We\'re aiming for lap {n}.', LAPS], pitWin0: ['La fenêtre d\'arrêt est ouverte.', 'The pit window is open.'],
    tyreHot: ['Tes pneus surchauffent. Doucement en sortie de virage.', 'Your tyres are overheating. Easy on the exits.'], tyreCliff: ['Tes pneus vont bientôt lâcher. Prépare-toi à rentrer.', 'Your tyres are about to go off. Get ready to box.'],
    pWingF: ['Ton aileron avant est abîmé. On le change au prochain arrêt.', 'Your front wing is damaged. We\'ll change it at the next stop.'], pWing: ['Ton aileron est abîmé. On le change au prochain arrêt.', 'Your wing is damaged. We\'ll change it at the next stop.'], pSusp: ['La suspension est touchée. La voiture va tirer d\'un côté.', 'The suspension\'s damaged. The car will pull to one side.'],
    wear: ['Tes pneus sont usés à {n} pour cent.', 'Your tyres are {n} percent worn.', range(1, 10).map((x) => 10 * x)], wear0: ['Tes pneus sont presque neufs.', 'Your tyres are nearly new.'], tCold: ['Ils sont encore froids.', 'They\'re still cold.'], tOk: ['La température est bonne.', 'Temperatures are good.'], tHot: ['Ils sont trop chauds.', 'They\'re too hot.'],
    wDur: ['Il pleut, et ça va durer jusqu\'au bout.', 'It\'s raining, and it will last to the end.'], wEnd: ['Il pleut encore, mais ça devrait s\'arrêter dans {n} tours environ.', 'It\'s still raining, but it should stop in about {n} laps.', range(2, 12)], wEnd1: ['Il pleut encore, mais ça va bientôt s\'arrêter.', 'It\'s still raining, but it will stop soon.'], wAt: ['On attend la pluie dans {n} tours environ. Prépare-toi.', 'We expect rain in about {n} laps. Be ready.', range(2, 20)], wAt1: ['La pluie arrive d\'un instant à l\'autre. Prépare-toi.', 'Rain is coming any moment. Be ready.'], wAtL: ['La pluie est annoncée, mais pas tout de suite.', 'Rain is forecast, but not yet.'], wDry: ['La pluie a cessé, la piste sèche.', 'The rain has stopped, the track is drying.'], wNo: ['Pas de pluie prévue avant l\'arrivée.', 'No rain expected before the finish.'],
    planNo: ['On n\'a pas de plan d\'arrêt pour cette course.', 'We have no pit plan for this race.'], plan0: ['On va au bout sans s\'arrêter.', 'We\'re going to the end without stopping.'], planAt: ['Prochain arrêt au tour {n}.', 'Next stop on lap {n}.', LAPS], planAt0: ['L\'arrêt est encore loin.', 'The stop is still a long way off.'], fuelOk: ['On a assez d\'essence pour finir.', 'We have enough fuel to finish.'], fuelNo: ['On est trop court en essence.', 'We\'re short on fuel.'],
    mateNo: ['Tu n\'as pas de coéquipier dans cette course.', 'You have no team-mate in this race.'], mateP: ['Ton coéquipier est {p}.', 'Your team-mate is {p}.', POS], mateL: ['Ton coéquipier mène la course.', 'Your team-mate is leading.'], mateA: ['Il est devant toi.', 'They\'re ahead of you.'], mateB: ['Il est derrière toi.', 'They\'re behind you.'],
    dNo: ['Rien à signaler, la voiture est saine.', 'Nothing to report, the car is fine.'], dS: ['Quelques dégâts, rien de grave.', 'Some damage, nothing serious.'], dM: ['La voiture est bien abîmée.', 'The car is quite damaged.'], dL: ['La voiture est très abîmée. Fais attention.', 'The car is badly damaged. Be careful.'], dFlat: ['Tu as une crevaison !', 'You have a puncture!'], dFix: ['On répare au prochain arrêt.', 'We\'ll fix it at the next stop.'], dPL: ['Elle tire à gauche.', 'It\'s pulling to the left.'], dPR: ['Elle tire à droite.', 'It\'s pulling to the right.'], dEng: ['Le moteur est intact.', 'The engine is fine.']
  };
  /* commentateurs : 0 Marc (décrit l'action), 1 Julie (explique). Avec {a}, la même phrase est enregistrée une fois par pilote */
  const C = {
    cGo: [0, 'C\'est parti ! Quel départ !', 'And they\'re off! What a start!'],
    lead: [0, '{a} prend la tête de la course !', '{a} takes the lead!'], lead0: [0, 'Changement en tête de la course !', 'We have a new leader!'],
    crash: [0, 'Oh ! Gros accrochage pour {a} !', 'Oh! Big crash for {a}!'], crash0: [0, 'Oh ! Gros accrochage dans le peloton !', 'Oh! Big crash in the pack!'],
    flip: [0, '{a} part en tonneau ! Quel accident !', '{a} goes over! What a crash!'], flip0: [0, 'Un tonneau ! Quel accident !', 'A rollover! What a crash!'],
    engine: [1, 'Casse moteur pour {a}. C\'est l\'abandon.', 'Engine failure for {a}. That\'s the end of the race.'], engine0: [1, 'Casse moteur, c\'est l\'abandon.', 'Engine failure, that\'s a retirement.'],
    lastLap: [0, 'Dernier tour ! {a} est toujours en tête !', 'Last lap! {a} still leads!'], lastLap0: [0, 'C\'est le dernier tour ! Tout peut encore arriver !', 'This is the last lap! Anything can still happen!'],
    half: [1, 'On est à mi-course, et rien n\'est joué.', 'We\'re at half distance, and nothing is decided.'], stage: [0, 'La manche est terminée ! Quelle bagarre !', 'That\'s the stage! What a fight!'],
    win: [0, 'Et c\'est la victoire pour {a} ! Quelle course !', 'And {a} wins it! What a race!'], win0: [0, 'Et c\'est la victoire ! Quelle course !', 'And that\'s the win! What a race!'],
    winMe: [0, 'Oui ! Victoire ! Une course magnifique !', 'Yes! Victory! A magnificent race!'], win2: [1, '{a} termine deuxième. Belle performance.', '{a} finishes second. A fine performance.'], win20: [1, 'Quelle performance. On s\'est régalés.', 'What a performance. We loved every lap.'], pod: [1, 'Et un podium mérité, après une superbe course.', 'And a well-earned podium, after a superb race.']
  };
  const near = (a, x) => a.reduce((b, v) => (Math.abs(v - x) < Math.abs(b - x) ? v : b), a[0]);
  const lang = () => (I18N.lang === 'en' ? 'en' : 'fr');
  const fill = (lg, s, n) => s.replace(/\{([np])\}/g, (m, k) => word(lg, k, n));
  /* phrase de l'ingénieur ; n absent de la liste : la phrase de secours (alt), sinon rien */
  function eng(k, n, alt) { const e = L[k], lg = lang(); if (!e) return null; if (e[2] && !e[2].includes(n)) return alt ? eng(alt) : null; return { r: 'R', t: fill(lg, e[lg === 'en' ? 1 : 0], n) }; }
  const last = (name) => String(name || '').trim().split(/\s+/).pop();
  function com(k, name) { const e = C[k], a = name ? last(name) : ''; if (!e) return null; const s = e[lang() === 'en' ? 2 : 1]; if (!s.includes('{a}')) return { r: 'C' + e[0], t: s }; const o = { r: 'C' + e[0], n: a, t: s.replace('{a}', a) }; if (C[k + '0']) o.alt = com(k + '0'); return o; }
  const gap = (g, x, lt) => (x < 0.7 ? eng(g + 'Tight') : x >= Math.min(65, lt * 0.98) ? eng(g + 'Far') : near(GAP, x) === 1 ? eng(g + 'One') : eng(g + 'Gap', near(GAP, x)));
  /* ce que dit la radio pour un message à nombres ou à noms ; les autres sont dits tels quels */
  const R = {
    gain: (q) => eng('gain', q.n), fin: (q) => eng('fin', q.n, 'fin0'), fuelLow: (q) => (Math.floor(+q.n) >= 2 ? eng('fuelLow', Math.min(3, Math.floor(+q.n))) : eng('fuelLow1')), tyres: () => eng('tyres'), fastLap: () => eng('fastLap'), dmg1: () => eng('dmg1'), heat: () => eng('heat'),
    rival: (q) => eng(q.d === T('devant') ? 'rivalA' : 'rivalB'), mateBy: () => eng('mateBy'), mateGone: () => eng('mateGone'), stage: () => eng('stage'), penSec: (q) => eng('penSec', q.s, 'pen0'), penFin: (q) => eng('penFin', q.s, 'pen0'), fuelSave: () => eng('fuelSave'), finPen: (q) => eng('penFin', q.s, 'pen0'),
    wreck: (q) => eng(q.w === T('à gauche') ? 'wreckL' : q.w === T('à droite') ? 'wreckR' : 'wreckM'), blue: () => eng('blue'), pitWin: (q) => eng('pitWin', q.l, 'pitWin0'), tyreHot: () => eng('tyreHot'), tyreCliff: () => eng('tyreCliff'), pWing: () => eng('pWing'), pSusp: () => eng('pSusp')
  };
  const K = {
    go: () => com('cGo'), lead: (q) => com('lead', q.a), crash: (q) => com('crash', q.a), flip: (q) => com('flip', q.a), engine: (q) => com('engine', q.a), lastLap: (q) => com('lastLap', q.a), lastLapB: (q) => com('lastLap', q.a), half: () => com('half'), stage: () => com('stage'),
    win: (q) => com('win', q.a), win2: (q) => com('win2', q.b)
  };
  /* voix de chaque message sans version parlée : Marc ou Julie */
  const JULIE = new Set(['night', 'yellow', 'rain', 'rainHard', 'dry', 'half', 'halfMe', 'engine', 'win2', 'pod']);
  const whoOf = (key) => (JULIE.has(key) ? 1 : 0);
  function of(ch, key, tpl, par) {
    const f = (ch === 'R' ? R : K)[key]; if (f) { const x = f(par || {}); return x ? [x] : null; }
    return /\{\w+\}/.test(tpl) ? null : [{ r: ch === 'R' ? 'R' : 'C' + whoOf(key), t: T(tpl) }];
  }
  /* toutes les phrases à enregistrer dans la langue en cours (tools/voix/liste.js) : { r: rôle, n: pilote, t: texte } */
  function all(names) {
    const o = [], add = (x) => { if (x && !o.some((y) => y.r === x.r && y.t === x.t)) o.push({ r: x.r, n: x.n || '', t: x.t }); };
    for (const k in L) { const e = L[k]; if (e[2]) for (const n of e[2]) add(eng(k, n)); else add(eng(k)); }
    for (const [ch, tab] of [['R', Chatter.RADIO], ['C', Chatter.CAST]]) for (const k in tab) for (const t of tab[k]) if (!(ch === 'R' ? R : K)[k]) { const x = of(ch, k, t); if (x) x.forEach(add); }
    for (const k in C) if (!C[k][1].includes('{a}')) add(com(k));
    for (const t of Radio.TYRE_STATE) add({ r: 'R', t: T(t) });
    for (const n of names) for (const k in C) if (C[k][1].includes('{a}')) add(com(k, n));
    return o;
  }
  return { of, eng, com, gap, all, whoOf, last };
})();

const Voix = (() => {
  const DIR = 'voix/', KEEP = 48;
  let lang = '', idx = null, off = false, cur = null, bus = null, seq = 0; const packs = new Map(), bufs = new Map(), stat = { said: 0, cut: 0, miss: 0 };
  const lg = () => (I18N.lang === 'en' ? 'en' : 'fr');
  /* un paquet : téléchargé une fois ; null tant qu'il n'est pas là */
  function pack(g) {
    const e = idx && idx.g[g]; if (!e) return null; let p = packs.get(e.f);
    if (!p) { p = { d: null }; packs.set(e.f, p); fetch(DIR + e.f).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status)))).then((b) => { p.d = b; }).catch(() => { packs.delete(e.f); p.bad = true; }); }
    return p.d ? p : null;
  }
  /* début de course : la liste et les deux paquets de base. Un pilote a son petit paquet, demandé quand il entre dans les premiers (want) :
     sur un téléphone, on ne télécharge pas tout le peloton */
  let busyIdx = false;
  function load() {
    if (off) return;
    if (lang !== lg()) { lang = lg(); idx = null; busyIdx = false; packs.clear(); bufs.clear(); }
    if (idx) { pack('R'); pack('C'); return; }
    if (busyIdx) return; busyIdx = true; const l = lang;
    fetch(DIR + l + '.json').then((r) => (r.ok ? r.json() : null)).then((j) => { if (l === lang && j && j.g) { idx = j; load(); } }).catch(() => { if (l === lang) busyIdx = false; });
  }
  const group = (x) => (x.n ? x.n : x.r === 'R' ? 'R' : 'C');
  const spot = (x) => { const e = idx && idx.g[group(x)], c = e && e.t[x.r + '|' + x.t]; return c && pack(group(x)) ? { f: e.f, a: c[0], n: c[1] } : null; };
  const find = (x) => (x ? (spot(x) ? x : x.alt && spot(x.alt) ? x.alt : null) : null);
  function decode(x) {
    const s = spot(x), id = s.f + ':' + s.a, h = bufs.get(id); if (h) { bufs.delete(id); bufs.set(id, h); return h; }
    const A = Sound.api(), p = new Promise((ok, ko) => { const r = A.ctx.decodeAudioData(packs.get(s.f).d.slice(s.a, s.a + s.n), ok, ko); if (r && r.catch) r.catch(ko); });
    bufs.set(id, p); p.catch(() => bufs.delete(id)); if (bufs.size > KEEP) bufs.delete(bufs.keys().next().value); return p;
  }
  function chain(A) {          // R : bande étroite et légère saturation, comme dans un casque ; C : la voix entière
    const { ctx, master } = A, out = ctx.createGain(); out.connect(master);
    const f = (type, freq, q, g) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = freq; if (q) b.Q.value = q; if (g) b.gain.value = g; return b; };
    const R = f('highpass', 380, 0.8), r2 = f('peaking', 1700, 0.8, 5), sh = ctx.createWaveShaper(), r3 = f('lowpass', 3600, 0.8), rg = ctx.createGain(), C = f('highpass', 90, 0.7), c2 = f('peaking', 2800, 0.8, 3);
    const cv = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(2.4 * x) / Math.tanh(2.4); } sh.curve = cv; rg.gain.value = 0.75;
    R.connect(r2); r2.connect(sh); sh.connect(r3); r3.connect(rg); rg.connect(out); C.connect(c2); c2.connect(out);
    return { ctx, out, R, C };
  }
  function stop() { const c = cur; cur = null; seq++; if (c) { for (const s of c.src) { try { s.onended = null; s.stop(); } catch (e) {} } Sound.duck(1); } }
  /* hors ligne (Réglages → Partie) : liste des paquets de la langue en cours, état du cache,
     téléchargement explicite. Les GET même origine sont gardés par le service worker ;
     sans service worker, le cache HTTP du navigateur fait ce qu'il peut. */
  async function files() {
    if (lang !== lg()) { lang = lg(); idx = null; packs.clear(); bufs.clear(); }
    if (!idx) {
      try { const r = await fetch(DIR + lang + '.json'); if (r.ok) idx = await r.json(); } catch (e) { /* hors ligne sans copie */ }
    }
    if (!idx || !idx.g) return [];
    return [...new Set(Object.values(idx.g).map((e) => e.f).filter(Boolean))];
  }
  async function cacheEtat() {
    const fs = await files(); let cached = 0;
    if (window.caches) for (const f of fs) { try { if (await caches.match(DIR + f)) cached++; } catch (e) {} }
    return { cached, total: fs.length };
  }
  async function downloadAll(onProgress) {
    const fs = await files(); let done = 0, ok = 0;
    const one = async (f) => {
      try { const r = await fetch(DIR + f); if (r.ok) { await r.arrayBuffer(); ok++; } } catch (e) { /* compté incomplet */ }
      done++; if (onProgress) onProgress(done, fs.length);
    };
    let i = 0; const worker = async () => { while (i < fs.length) await one(fs[i++]); };
    await Promise.all(Array.from({ length: Math.min(4, fs.length) }, worker));
    const etat = await cacheEtat();
    return { ok: fs.length > 0 && ok === fs.length, cached: etat.cached, total: fs.length };
  }
  return {
    stat, load, files, cacheEtat, downloadAll, want(who) { if (idx && !off) for (const n of who) pack(Dire.last(n)); },
    get ready() { return !!(idx && !off); }, get on() { return !off; }, set on(v) { off = !v; if (off) stop(); },
    /* peut-on dire au moins une de ces phrases tout de suite ? */
    can(list) { return !off && !!list && Sound.live() && list.some(find); },
    busy: () => !!cur,
    cancel() { if (cur) stat.cut++; stop(); },
    say(list, vol, rate) {
      if (off || !list || !Sound.live()) return false; const L = list.map(find).filter(Boolean); if (!L.length) { stat.miss++; return false; }
      const A = Sound.api(); if (!bus || bus.ctx !== A.ctx) bus = chain(A);
      stop(); const me = cur = { src: [] }, k = seq; bus.out.gain.value = 1.9 * vol; stat.said++; Sound.duck(0.55);
      Promise.all(L.map(decode)).then((B) => {
        if (k !== seq) return; let t = A.ctx.currentTime + 0.01;
        B.forEach((b, i) => { const s = A.ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate || 1; s.connect(L[i].r === 'R' ? bus.R : bus.C); s.start(t); t += b.duration / (rate || 1) + 0.12; me.src.push(s); });
        me.src[me.src.length - 1].onended = () => { if (cur === me) { cur = null; Sound.duck(1); } };
      }).catch(() => { if (cur === me) stop(); });
      return true;
    }
  };
})();

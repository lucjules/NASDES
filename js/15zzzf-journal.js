'use strict';
/* =====================================================================
   15zzzf. LE JOURNAL : la Gazette du paddock raconte tes courses et tes saisons (docs/CARRIERE.md)
   - Après chaque manche de carrière, Journal.race relève ce qui s'est vraiment passé (grille, arrivée, dépassements du dernier tour, accident,
     duel avec le rival et le coéquipier, pluie, neutralisations, meilleur tour, championnat) ; Journal.season, le bilan de la saison.
   - Seuls ces faits sont gardés (c.jr) : le texte est écrit à l'affichage, dans la langue du joueur. Chaque titre a plusieurs tournures, et
     deux courses de même genre n'ont jamais la même deux fois de suite.
   - Rien ne s'ouvre tout seul : le titre est sur l'écran d'arrivée et sur l'écran principal de la carrière, l'article dans la page Journal.
   Le pilote est toujours nommé, au présent et sans accord : son genre n'est pas connu.
   ===================================================================== */
/* titres : genre de course → tournures */
const JR_TITLES = {
  win1: [HT('La première !', 'The first one!'), HT('{me} ouvre son compteur', '{me} opens the account')],
  winlate: [HT('{me} gagne dans le dernier tour', '{me} wins it on the last lap'), HT('Tout au dernier tour !', 'All on the last lap!'), HT('Dernier tour, première place', 'Last lap, first place')],
  winphoto: [HT('{gap} s : {me} gagne d\'un souffle', '{gap} s: {me} wins by a whisker'), HT('La victoire à la photo', 'A photo-finish win'), HT('{me} résiste à {near}', '{me} holds off {near}')],
  winback: [HT('De la {g} place à la victoire', 'From {g} to victory'), HT('Rien n\'arrête {me}', 'Nothing stops {me}'), HT('La remontée parfaite', 'The perfect comeback')],
  winpole: [HT('{me} de bout en bout', '{me} from start to finish'), HT('Pole et victoire pour {me}', 'Pole and victory for {me}'), HT('Personne devant {me}', 'Nobody ahead of {me}')],
  win: [HT('{me} s\'impose', '{me} takes the win'), HT('Victoire de {me}', 'Victory for {me}'), HT('{me} fait la loi', '{me} calls the shots'), HT('Le drapeau à damier pour {me}', 'The chequered flag for {me}')],
  pod1: [HT('Premier podium pour {me}', 'First podium for {me}'), HT('{me} découvre le podium', '{me} discovers the podium')],
  photo: [HT('{gap} s de trop', '{gap} s short'), HT('{me} échoue d\'un souffle', '{me} misses out by a whisker'), HT('{near} sauve sa victoire', '{near} saves the win')],
  podback: [HT('{me} remonte jusqu\'au podium', '{me} climbs to the podium'), HT('De la {g} place au podium', 'From {g} to the podium'), HT('Un podium venu de loin', 'A podium from way back')],
  pod: [HT('{me} sur le podium', '{me} on the podium'), HT('Encore du solide pour {me}', 'Another strong one from {me}'), HT('{w} gagne, {me} le suit de près au classement', '{w} wins, {me} close behind in the order'), HT('Un trophée de plus pour {me}', 'One more trophy for {me}')],
  back: [HT('{n} places gagnées : la remontée de {me}', '{n} places gained: {me} charges back'), HT('{me} double sans compter', '{me} keeps on passing'), HT('Partir loin, finir {p}', 'Start far back, finish {p}')],
  top: [HT('{me} prend de gros points', '{me} banks big points'), HT('Course propre pour {me}', 'A clean race for {me}'), HT('{me} dans le bon groupe', '{me} in the right group'), HT('{p} place et du travail bien fait', '{p} place and a job well done')],
  drop: [HT('{me} recule', '{me} slips back'), HT('Une course à oublier', 'A race to forget'), HT('Le peloton avale {me}', 'The pack swallows {me}')],
  mid: [HT('{w} gagne, {me} limite les dégâts', '{w} wins, {me} limits the damage'), HT('Loin devant, {w}', '{w}, far ahead'), HT('{me} reste dans le peloton', '{me} stays in the pack'), HT('Journée tranquille pour {me}', 'A quiet day for {me}')],
  crash: [HT('Fin de course dans la tôle', 'A race ending in bent metal'), HT('{me} s\'arrête au tour {lap}', '{me} stops on lap {lap}'), HT('L\'accident de trop', 'One crash too many')],
  mech: [HT('La mécanique trahit {me}', 'Machinery lets {me} down'), HT('Moteur cassé, course finie', 'Blown engine, race over'), HT('La malchance s\'invite', 'Bad luck drops in')],
  quit: [HT('{me} rentre au garage', '{me} heads for the garage'), HT('Journée écourtée pour {me}', 'A short day for {me}')],
  dsq: [HT('Drapeau noir pour {me}', 'Black flag for {me}'), HT('Les commissaires tranchent', 'The stewards decide')]
};
/* la première phrase, selon la même famille */
const JR_LEAD = {
  winlate: [HT('Il reste un tour, et {me} attaque. {b} ne peut rien faire : la victoire change de mains en vue du drapeau.', 'One lap to go, and {me} attacks. {b} can do nothing: the win changes hands within sight of the flag.'), HT('{b} croit tenir sa victoire. {me} la prend dans le dernier tour.', '{b} thinks the win is safe. {me} takes it on the last lap.')],
  winphoto: [HT('{me} coupe la ligne {gap} s avant {near}. Il fallait regarder deux fois.', '{me} crosses the line {gap} s ahead of {near}. You had to look twice.'), HT('{near} revient, se décale, attaque : {me} garde {gap} s et la victoire.', '{near} closes in, pulls out, attacks: {me} keeps {gap} s and the win.')],
  winback: [HT('{me} part {g} et double {n} adversaires au classement. À l\'arrivée, il n\'y a plus personne devant.', '{me} starts {g} and makes up {n} places. At the finish there is nobody left ahead.'), HT('Au départ, {n} voitures devant {me}. À l\'arrivée, aucune.', 'At the start, {n} cars ahead of {me}. At the finish, none.')],
  winpole: [HT('Pole le samedi, victoire le dimanche : {me} ne laisse que des miettes, et {w2} prend la 2e place.', 'Pole on Saturday, victory on Sunday: {me} leaves only crumbs, and {w2} takes 2nd place.'), HT('{me} part devant et finit devant. {w2} complète le duo de tête.', '{me} starts in front and finishes in front. {w2} completes the top two.')],
  win: [HT('Au départ, {me} occupe la {g} place. À l\'arrivée, {w2} doit se contenter de la 2e.', 'At the start, {me} sits {g}. At the finish, {w2} has to settle for 2nd.'), HT('{me} choisit le bon moment, passe devant et ne regarde plus derrière. {w2} finit 2e.', '{me} picks the right moment, takes the lead and never looks back. {w2} finishes 2nd.')],
  photo: [HT('{near} gagne avec {gap} s d\'avance sur {me}. Un tour de plus, et l\'histoire changeait peut-être.', '{near} wins by {gap} s from {me}. One more lap, and the story might have changed.'), HT('Roue dans roue jusqu\'à la ligne : {near} passe en premier, {me} finit à {gap} s.', 'Wheel to wheel to the line: {near} gets there first, {me} finishes {gap} s back.')],
  podback: [HT('Parti loin sur la grille ({g}), le n° {num} finit {p} : {n} places gagnées et une coupe à la clé.', 'From far back on the grid ({g}), number {num} finishes {p}: {n} places gained and a cup to show for it.'), HT('{n} places gagnées, et {me} finit {p}. Seule la victoire de {w} manque au tableau.', '{n} places gained, and {me} finishes {p}. Only the win, taken by {w}, is missing.')],
  pod: [HT('{w} gagne la course. {me} finit {p}, avec le podium et les points qui vont avec.', '{w} wins the race. {me} finishes {p}, with the podium and the points that go with it.'), HT('Départ {g}, arrivée {p} : {me} monte sur le podium, derrière {w}.', 'Started {g}, finished {p}: {me} steps onto the podium, behind {w}.')],
  back: [HT('{me} part {g}, finit {p}, et laisse {n} places derrière. Devant, {w} gagne.', '{me} starts {g}, finishes {p}, and leaves {n} places behind. Up front, {w} wins.'), HT('La victoire est pour {w}, mais la remontée du jour va à {me} : {g} au départ, {p} à l\'arrivée.', 'The win goes to {w}, but the charge of the day belongs to {me}: {g} at the start, {p} at the finish.')],
  top: [HT('{w} gagne. {me}, {g} au départ, finit {p} et ramène de bons points.', '{w} wins. {me}, {g} on the grid, finishes {p} and brings home good points.'), HT('Pas de podium, mais une {p} place utile pour {me}. La victoire va à {w}.', 'No podium, but a useful {p} place for {me}. The win goes to {w}.')],
  drop: [HT('{me} part {g} et finit {p}. Le rythme n\'y est pas, et {w} en profite pour gagner.', '{me} starts {g} and finishes {p}. The pace is not there, and {w} takes the win.'), HT('La {g} place de la grille promettait mieux. {me} finit {p}, loin de {w}, qui gagne.', '{g} on the grid promised better. {me} finishes {p}, far from {w}, who wins.')],
  mid: [HT('{me} part {g} et finit {p}, sans se mêler à la lutte pour la victoire. Elle revient à {w}.', '{me} starts {g} and finishes {p}, away from the fight for the win. It goes to {w}.'), HT('{w} gagne devant {w2}. Pour {me}, c\'est une {p} place, au milieu du peloton.', '{w} wins ahead of {w2}. For {me} it is {p}, in the middle of the pack.')],
  crash: [HT('Tour {lap} : la course de {me} s\'arrête là. {w} gagne.', 'Lap {lap}: that is where the race ends for {me}. {w} wins.'), HT('La voiture n° {num} ne voit pas l\'arrivée : trop de dégâts au tour {lap}. {w} gagne sans elle.', 'Car number {num} does not see the finish: too much damage on lap {lap}. {w} wins without it.')],
  mech: [HT('De la fumée, puis plus rien : le moteur de {me} lâche au tour {lap}. {w} gagne.', 'Smoke, then nothing: the engine lets {me} down on lap {lap}. {w} wins.'), HT('Rien à faire contre une panne. {me} se gare au tour {lap}, et {w} gagne.', 'Nothing to be done against a failure. {me} parks on lap {lap}, and {w} wins.')],
  quit: [HT('{me} met fin à sa course au tour {lap}. {w} gagne.', '{me} ends the race on lap {lap}. {w} wins.')],
  dsq: [HT('Disqualification : {me} ne marque rien aujourd\'hui. {w} gagne.', 'Disqualified: {me} scores nothing today. {w} wins.')]
};
/* les faits du jour : condition → tournures ; les premiers comptent le plus */
const JR_FACTS = [
  ['mile_r50', (e) => e.mi === 'r50', [HT('C\'était son 50e départ.', 'It was start number 50.')]],
  ['mile_r100', (e) => e.mi === 'r100', [HT('C\'était son 100e départ.', 'It was start number 100.')]],
  ['mile_w', (e) => /^w(10|25|50)$/.test(e.mi), [HT('Le compteur affiche maintenant {mw} victoires.', 'The tally now reads {mw} wins.')]],
  ['streak', (e) => e.p === 1 && e.sw >= 2, [HT('C\'est la {sw} victoire de suite.', 'That makes it win number {swn} in a row.')]],
  ['streakp', (e) => e.p > 1 && e.p <= 3 && e.sp >= 3, [HT('Voilà {spn} podiums de suite.', 'That is {spn} podiums in a row.')]],
  ['hit', (e) => e.out === 1 && e.hn, [HT('Dans le choc, une autre voiture : celle de {hn}.', 'Another car was involved: the one of {hn}.'), HT('{hn} était de l\'accident.', '{hn} was part of the crash.')]],
  ['last', (e) => !e.out && e.p > 1 && e.lb, [HT('Le dernier tour est pour {me}, qui passe {lb} en vue de l\'arrivée.', 'The last lap belongs to {me}, who passes {lb} within sight of the finish.'), HT('{lb} pensait garder sa place : {me} la prend dans le dernier tour.', '{lb} hoped to keep the place: {me} takes it on the last lap.')]],
  ['lost', (e) => !e.out && !e.lb && e.ll, [HT('Le dernier tour coûte une place : {ll} passe {me} juste avant l\'arrivée.', 'The last lap costs a place: {ll} passes {me} just before the finish.')]],
  ['led', (e) => e.bp === 1 && e.p !== 1, [HT('{me} a pourtant mené la course.', '{me} had led the race, though.'), HT('Un moment, la première place était à {me}.', 'For a while, first place belonged to {me}.')]],
  ['peak', (e) => e.bp > 1 && e.p && e.p - e.bp >= 3, [HT('Au plus haut, {me} occupait la {bp} place.', 'At best, {me} was running {bp}.')]],
  ['wet', (e) => e.wet, [HT('La pluie a tout compliqué : freiner tôt, glisser peu, espérer beaucoup.', 'Rain made everything harder: brake early, slide little, hope a lot.'), HT('Sur une piste mouillée, chaque virage était un pari.', 'On a wet track, every corner was a gamble.')]],
  ['fl', (e) => e.fl, [HT('Le meilleur tour de la course est aussi pour {me}.', 'The fastest lap of the race also goes to {me}.'), HT('Personne n\'a tourné plus vite que {me}.', 'Nobody lapped faster than {me}.')]],
  ['rvwin', (e) => e.rv && e.p && (!e.rp || e.p < e.rp) && e.rv !== e.near, [HT('Le duel du jour tourne bien : {rv}, son rival, finit derrière.', 'The duel of the day goes well: {rv}, the rival, finishes behind.'), HT('{rv} cherchera la revanche : le rival est battu.', '{rv} will want revenge: the rival is beaten.')]],
  ['rvlose', (e) => e.rv && e.rp && e.rp > 1 && (!e.p || e.rp < e.p), [HT('{rv}, son rival, finit devant ({rp}).', '{rv}, the rival, finishes ahead ({rp}).'), HT('Le rival, {rv}, marque des points précieux avec sa {rp} place.', 'The rival, {rv}, scores valuable points with {rp} place.')]],
  ['leads', (e) => e.ld >= 5, [HT('{ld} changements en tête : le public en a eu pour son argent.', '{ld} lead changes: the crowd got its money\'s worth.')]],
  ['sc', (e) => e.sc >= 2, [HT('Neutralisée {sc} fois, la course n\'a jamais trouvé son rythme.', 'Neutralised {sc} times, the race never found its rhythm.')]],
  ['mtwin', (e) => e.mt && e.p && e.mp && e.p < e.mp, [HT('Dans l\'écurie, {me} finit devant {mt} ({mp}).', 'Within the team, {me} finishes ahead of {mt} ({mp}).'), HT('Côté écurie, le coéquipier, {mt}, finit {mp}.', '{mt}, the team-mate, finishes {mp}.')]],
  ['mtlose', (e) => e.mt && e.p && e.mp && e.p > e.mp, [HT('Dans l\'écurie, l\'avantage va à {mt} ({mp}).', 'Within the team, {mt} has the edge ({mp}).')]],
  ['passes', (e) => e.ps >= 8, [HT('Au total, {ps} dépassements.', '{ps} overtakes in all.')]]
];
const JR_EV = {          // week-end à part : ce que la course avait de spécial
  nuit: HT('Sous les projecteurs, la course a tenu ses promesses.', 'Under the lights, the race kept its promises.'), classique: HT('C\'était la grande classique de la saison, la plus longue de toutes.', 'It was the classic of the season, the longest of all.'),
  court: HT('Sur une distance réduite, il fallait attaquer tout de suite.', 'Over a reduced distance, you had to attack straight away.'), inverse: HT('La grille inversée avait mis les plus rapides au milieu du trafic.', 'The inverted grid had put the fastest cars in traffic.'),
  chaud: HT('Sous la canicule, les pneus ont souffert.', 'In the heatwave, the tyres suffered.'), aube: HT('Départ à l\'aube, piste froide et mains gelées.', 'Dawn start, cold track and frozen hands.')
};
const JR_SEASON = {
  champ: [HT('{me} remporte le titre !', '{me} wins the title!'), HT('Le titre est pour {me}', 'The title goes to {me}')],
  pod: [HT('{r} place : {me} touche le titre du doigt', '{r}: {me} within reach of the title'), HT('{ch} remporte le titre, {me} finit {r}', '{ch} takes the title, {me} finishes {r}')],
  promo: [HT('{me} monte d\'une division', '{me} moves up a division')], releg: [HT('{me} descend d\'une division', '{me} drops a division')],
  mid: [HT('{ch} remporte le titre, {me} apprend', '{ch} takes the title, {me} learns'), HT('Fin de saison : {me} finit {r}', 'Season over: {me} finishes {r}')]
};

const Journal = (() => {
  const MAXR = 40, MAXS = 30, EVS = () => Object.keys(RDV);
  const pts = (n) => n + ' ' + T(n > 1 ? HT('points', 'points') : HT('point', 'point'));
  const dec = (x) => { const s = (x / 100).toFixed(2); return I18N.lang === 'en' ? s : s.replace('.', ','); };
  const nm = (s) => String(s || '').replace(/[<>]/g, '').slice(0, 24);
  const list = (c) => c.jr || (c.jr = []);
  function push(c, e) {
    const L = list(c), k = kind(e); e.q = L.length ? Math.max(...L.map((x) => x.q)) + 1 : 0;
    e.x = 0; for (let i = L.length - 1; i >= 0; i--) if (L[i].k === e.k && kind(L[i]) === k) { e.x = L[i].x + 1; break; }          // la tournure suivante
    L.push(e);
    for (const [t, m] of [['r', MAXR], ['s', MAXS]]) { let n = L.filter((x) => x.k === t).length; for (let i = 0; i < L.length && n > m; i++) if (L[i].k === t) { L.splice(i--, 1); n--; } }
    return e;
  }
  /* le genre de la course : il choisit le titre et la première phrase */
  function kind(e) {
    if (e.k === 's') return e.r === 1 ? 'champ' : e.res === 1 ? 'promo' : e.res === 2 ? 'releg' : e.r <= 3 ? 'pod' : 'mid';
    if (e.out) return ['', 'crash', 'mech', 'quit', 'dsq'][e.out];
    const up = e.g ? e.g - e.p : 0;
    if (e.p === 1) return e.mi === 'w1' ? 'win1' : e.lb ? 'winlate' : e.gap >= 0 && e.gap < 50 && e.near ? 'winphoto' : up >= 7 ? 'winback' : e.g === 1 && e.ev !== 'inverse' ? 'winpole' : 'win';
    if (e.p <= 3) return e.p === 2 && e.gap >= 0 && e.gap < 50 && e.near ? 'photo' : e.mi === 'p1' ? 'pod1' : up >= 6 ? 'podback' : 'pod';
    return up >= 6 ? 'back' : up <= -6 ? 'drop' : e.p <= Math.max(5, Math.round(e.n * 0.4)) ? 'top' : 'mid';
  }
  const leadKey = (e, k) => (k === 'win1' ? kind(Object.assign({}, e, { mi: '' })) : k === 'pod1' ? kind(Object.assign({}, e, { mi: '' })) : k);

  /* ---------- relevé des faits, juste après la course (avant la fin de saison, qui remet le classement à zéro) ---------- */
  function race(G, cs) {
    const c = G.career, p = G.player, R = G.race, v = G.venue, o = G.order.filter((x) => !x.absent), live = o.filter((x) => !x.out && !x.dsq), out = p.out || p.dsq;
    const sim = R.endT === 3 && !Moments.count, me = out ? 0 : cs.rank, M = sim ? [] : Moments.list, mine = p.idx, at = (i) => G.cars[i] ? nm(G.cars[i].name) : '', id = (i) => o.find((x) => x.id === i);
    const pass = M.filter((m) => (m.k === 'pass' || m.k === 'lead') && m.a === mine), lost = M.filter((m) => (m.k === 'pass' || m.k === 'lead') && m.b === mine), last = (L) => { const m = L.filter((q) => q.lap >= R.laps).pop(); return m; };
    const lp = last(pass), ll = last(lost), cr = M.filter((m) => m.k === 'crash' && m.me).pop(), rv = id(c.rival), mt = Pilote.on(c) || Patron.on(c) ? id(Meta.mateOf(c)) : null;
    let near = null, gap = -1; const score = G.scoreRace && G.scoreRace();
    if (!score && me && me <= 2) { const q = live.find((x) => x.finishPos === (me === 1 ? 2 : 1)); if (q && isFinite(q.finishTime) && isFinite(p.finishTime)) { gap = Math.round(Math.abs(q.finishTime - p.finishTime) * 100); near = q; } }
    let fl = null; for (const x of o) if (x.bestLap > 0 && isFinite(x.bestLap) && (!fl || x.bestLap < fl.bestLap)) fl = x;
    const st = Career.standings(c), i0 = st.findIndex((r) => r.id === 0), ri = i0 === 0 ? st[1] : st[0], who = (r) => (r && c.drivers[r.id] ? nm(c.drivers[r.id].name) : r && G.cars[r.id] ? nm(G.cars[r.id].name) : '');
    let sw = 0, sp = 0; for (let i = (c.rr || []).length - 1; i >= 0 && c.rr[i][0] === 1; i--) sw++; for (let i = (c.rr || []).length - 1; i >= 0 && c.rr[i][0] >= 1 && c.rr[i][0] <= 3; i--) sp++;
    const t = c.totals, mi = me === 1 && t.wins === 1 ? 'w1' : me === 1 && [10, 25, 50].includes(t.wins) ? 'w' + t.wins : me && me <= 3 && t.podiums === 1 ? 'p1' : t.races === 50 ? 'r50' : t.races === 100 ? 'r100' : '';
    const nx = cs.done ? null : Career.venue(c);
    return push(c, { k: 'r', s: c.season, r: c.round, c: c.cat, v: String(v.name).slice(0, 48), t: v.track, ev: v.rdv || '', n: o.length, g: clamp(G.startRank | 0, 0, 99), p: me, out: !out ? 0 : p.dsq ? 4 : p.blown ? 2 : p.retired ? 3 : 1, lap: clamp(p.lapNo | 0, 1, 999),
      w: live[0] && live[0] !== p ? nm(live[0].name) : '', w2: live[1] && live[1] !== p ? nm(live[1].name) : '', gap, near: near ? nm(near.name) : '', ld: M.filter((m) => m.k === 'lead').length, bp: pass.length ? Math.min(...pass.map((m) => (m.k === 'lead' ? 1 : m.pos))) : 0,
      lb: !out && lp && (!ll || ll.t < lp.t) ? at(lp.b) : '', ll: !out && ll && (!lp || lp.t < ll.t) ? at(ll.a) : '', hn: cr && cr.cars ? at(cr.cars.find((i) => i !== mine)) : '', ps: G.passes | 0, wet: (G.maxWet || 0) > 0.3 ? 1 : 0, sc: sim ? 0 : G.stats.cautions | 0,
      fl: !sim && fl === p ? 1 : 0, rv: rv ? nm(rv.name) : '', rp: rv && !rv.out && !rv.dsq ? live.indexOf(rv) + 1 : 0, mt: mt && mt !== rv ? nm(mt.name) : '', mp: mt && !mt.out && !mt.dsq ? live.indexOf(mt) + 1 : 0,
      pt: Math.round(cs.pts + (cs.stagePts || 0)), cb: cs.before, ca: i0 + 1, cg: ri ? Math.round(Math.abs(ri.p - st[i0].p)) : 0, cl: who(ri), mi, sw, sp, nx: nx ? String(nx.name).slice(0, 48) : '', ne: nx && nx.rdv || '' });
  }
  /* bilan : appelé après Career.endSeason, avec le résumé qu'elle rend ; les courses de la saison viennent du journal lui-même */
  function season(c, sm) {
    const L = list(c).filter((e) => e.k === 'r' && e.s === sm.season), z = L[L.length - 1], ok = L.filter((e) => e.p), best = ok.slice().sort((a, b) => a.p - b.p || b.g - b.p - (a.g - a.p))[0];
    return push(c, { k: 's', s: sm.season, c: z ? z.c : c.cat, d: sm.div, r: sm.rank, pt: Math.round(sm.pts), res: sm.res === 'promo' ? 1 : sm.res === 'releg' ? 2 : 0, ch: sm.rank === 1 ? '' : z ? z.cl : '', n: L.length, w: ok.filter((e) => e.p === 1).length, pd: ok.filter((e) => e.p <= 3).length, o: L.length - ok.length,
      bv: best ? best.v : '', bp: best ? best.p : 0, bg: best ? best.g : 0, cg: z ? z.cg : 0, cl: z && sm.rank === 1 ? z.cl : '', fl: L.filter((e) => e.fl).length });
  }

  /* ---------- écriture ---------- */
  /* sans nom choisi, le pilote est « le n° 24 » ; fix : du, au, d'Okafor, et la majuscule en tête de phrase */
  const meName = (c) => Patron.ace(c) || (c.driver && c.driver.name) || T(HT('le n° {n}', 'number {n}'), { n: c.driver ? c.driver.num : 0 });
  function fix(s) {
    if (I18N.lang !== 'en') s = s.replace(/\bde le n°/g, 'du n°').replace(/(^|\s)à le n°/g, '$1au n°').replace(/\bde (?=[AEIOUYÉÈ])/g, 'd\'');
    return s.replace(/(^|[.!?] )(le n°|number )/g, (m, a, b) => a + b[0].toUpperCase() + b.slice(1));
  }
  function vars(c, e) {
    return { me: meName(c), num: c.driver ? c.driver.num : 0, w: e.w || '?', w2: e.w2 || '?', b: e.lb, lb: e.lb, ll: e.ll, near: e.near, gap: e.gap >= 0 ? dec(e.gap) : '', g: ord(e.g || 1), p: ord(e.p || 1), n: Math.max(0, Math.abs((e.g || e.p) - e.p)), lap: e.lap, hn: e.hn, bp: ord(e.bp || 1), rv: e.rv, rp: ord(e.rp || 1),
      mt: e.mt, mp: ord(e.mp || 1), ld: e.ld, sc: e.sc, ps: e.ps, sw: ord(e.sw || 1), swn: e.sw, spn: e.sp, mw: String(e.mi || '').slice(1) };
  }
  const pick = (L, i) => L[((i % L.length) + L.length) % L.length];
  const title = (c, e) => fix(T(pick((e.k === 's' ? JR_SEASON : JR_TITLES)[kind(e)], e.x), e.k === 's' ? svars(c, e) : vars(c, e)));
  const svars = (c, e) => ({ me: meName(c), r: ord(e.r), ch: e.ch || '?', n: e.n, w: e.w, pd: e.pd, pt: pts(e.pt), v: T(e.bv), bp: ord(e.bp || 1), bg: ord(e.bg || 1), cg: pts(e.cg), cl: e.cl, o: e.o });
  /* l'article : des paragraphes de texte simple */
  const text = (c, e) => (e.k === 's' ? seasonText(c, e) : raceText(c, e)).map(fix);
  function raceText(c, e) {
    const P = vars(c, e), k = leadKey(e, kind(e)), out = [], skip = { winlate: ['last'], photo: [], winback: ['passes'] }[k] || [];
    const a = [T(pick(JR_LEAD[k] || JR_LEAD.mid, e.x), P)];
    if (e.mi === 'w1') a.push(T(HT('C\'est sa première victoire en carrière.', 'It is a first career win.'))); else if (e.mi === 'p1') a.push(T(HT('C\'est son premier podium en carrière.', 'It is a first career podium.')));
    out.push(a.join(' '));
    const F = JR_FACTS.filter(([id, ok]) => !skip.includes(id) && ok(e)).slice(0, 3).map(([, , L]) => T(pick(L, e.q), P));
    if (e.ev && JR_EV[e.ev] && F.length < 3) F.unshift(T(JR_EV[e.ev]));
    if (F.length) out.push(F.join(' '));
    /* le championnat, et la suite */
    const C = { me: P.me, r: ord(e.ca), g: pts(e.cg), l: e.cl, pt: pts(e.pt) }, z = [];
    if (e.cl) z.push(e.ca === 1 ? (e.cg ? T(HT('Au championnat, {me} mène avec {g} d\'avance sur {l}.', 'In the championship, {me} leads by {g} from {l}.'), C) : T(HT('Au championnat, {me} et {l} sont à égalité en tête.', 'In the championship, {me} and {l} are level at the top.'), C))
      : T(e.ca < e.cb ? HT('Au championnat, {me} remonte à la {r} place, à {g} de {l}.', 'In the championship, {me} climbs to {r}, {g} behind {l}.') : e.ca > e.cb ? HT('Au championnat, {me} descend à la {r} place, à {g} de {l}.', 'In the championship, {me} drops to {r}, {g} behind {l}.') : HT('Au championnat, {me} garde la {r} place, à {g} de {l}.', 'In the championship, {me} stays {r}, {g} behind {l}.'), C));
    if (e.nx) z.push(e.ne && RDV[e.ne] ? T(HT('Prochain rendez-vous : {v} ({e}).', 'Next up: {v} ({e}).'), { v: T(e.nx), e: T(RDV[e.ne].name).toLowerCase() }) : T(HT('Prochain rendez-vous : {v}.', 'Next up: {v}.'), { v: T(e.nx) }));
    else z.push(T(HT('La saison est finie. Le bilan est dans notre édition spéciale.', 'The season is over. The review is in our special edition.')));
    out.push(z.join(' ')); return out;
  }
  function seasonText(c, e) {
    const P = svars(c, e), out = [], a = [], b = [];
    a.push(e.r === 1 ? T(e.cl ? HT('Après {n} manches, plus personne ne peut rattraper {me} : {pt}, et {cg} d\'avance sur {cl}.', 'After {n} rounds, nobody can catch {me}: {pt}, and {cg} clear of {cl}.') : HT('Après {n} manches, plus personne ne peut rattraper {me}.', 'After {n} rounds, nobody can catch {me}.'), P)
      : T(e.ch ? HT('Le titre est pour {ch}. {me} finit la saison à la {r} place, avec {pt}.', 'The title goes to {ch}. {me} ends the season {r}, with {pt}.') : HT('{me} finit la saison à la {r} place, avec {pt}.', '{me} ends the season {r}, with {pt}.'), P));
    if (e.w) b.push(T(e.w > 1 ? HT('{w} victoires', '{w} wins') : HT('{w} victoire', '{w} win'), P)); if (e.pd) b.push(T(e.pd > 1 ? HT('{pd} podiums', '{pd} podiums') : HT('{pd} podium', '{pd} podium'), P)); if (e.o) b.push(T(e.o > 1 ? HT('{o} abandons', '{o} retirements') : HT('{o} abandon', '{o} retirement'), P));
    if (b.length) a.push(T(HT('Le compte de la saison : {x}.', 'The season in numbers: {x}.'), { x: b.join(', ') }));
    out.push(a.join(' '));
    if (e.bp) out.push(T(e.bp === 1 ? HT('Le plus beau jour : {v}, avec la victoire.', 'The best day: {v}, with the win.') : e.bg - e.bp >= 5 ? HT('Le plus beau jour : {v}, de la {bg} place sur la grille à la {bp} à l\'arrivée.', 'The best day: {v}, from {bg} on the grid to {bp} at the finish.') : HT('Le meilleur résultat : une {bp} place ({v}).', 'The best result: {bp} ({v}).'), P));
    out.push(T(e.res === 1 ? HT('La saison prochaine, {me} court une division plus haut. Les places y seront plus chères.', 'Next season {me} races one division higher. Every place will cost more.') : e.res === 2 ? HT('La saison prochaine se court une division plus bas. C\'est là que se préparent les retours.', 'Next season is one division lower. That is where comebacks are prepared.') : e.r === 1 ? HT('Reste le plus dur : défendre ce titre.', 'Now for the hardest part: defending this title.') : HT('Rendez-vous la saison prochaine, avec les compteurs à zéro.', 'See you next season, with the counters back at zero.'), P));
    return out;
  }
  const latest = (c) => { const L = c && c.jr; return L && L.length ? L[L.length - 1] : null; };

  /* ---------- sauvegarde : tout est borné ---------- */
  function san(a) {
    const I = (x, lo, hi, d) => (typeof x === 'number' && isFinite(x) ? Math.round(clamp(x, lo, hi)) : d), S = (x, n) => (typeof x === 'string' ? x.replace(/[<>]/g, '').slice(0, n) : ''), O = [];
    if (!Array.isArray(a)) return O;
    for (const e of a.slice(-(MAXR + MAXS))) {
      if (!e || typeof e !== 'object') continue; const cat = CAT[e.c] ? e.c : 'stock', q = I(e.q, 0, 1e6, O.length), x = I(e.x, 0, 1e6, 0);
      if (e.k === 's') O.push({ k: 's', s: I(e.s, 1, 999, 1), c: cat, d: I(e.d, 0, CFG.career.divs.length - 1, 0), r: I(e.r, 1, 99, 1), pt: I(e.pt, 0, 99999, 0), res: I(e.res, 0, 2, 0), ch: S(e.ch, 24), n: I(e.n, 0, 99, 0), w: I(e.w, 0, 99, 0), pd: I(e.pd, 0, 99, 0), o: I(e.o, 0, 99, 0), bv: S(e.bv, 48), bp: I(e.bp, 0, 99, 0), bg: I(e.bg, 0, 99, 0), cg: I(e.cg, 0, 99999, 0), cl: S(e.cl, 24), fl: I(e.fl, 0, 99, 0), q, x });
      else if (e.k === 'r') { const ot = I(e.out, 0, 4, 0), ev = (y) => (EVS().includes(y) ? y : '');
        O.push({ k: 'r', s: I(e.s, 1, 999, 1), r: I(e.r, 0, 40, 1), c: cat, v: S(e.v, 48), t: TRACKS[e.t] ? e.t : '', ev: ev(e.ev), n: I(e.n, 1, 99, 20), g: I(e.g, 0, 99, 0), p: ot ? 0 : I(e.p, 1, 99, 10), out: ot, lap: I(e.lap, 1, 999, 1), w: S(e.w, 24), w2: S(e.w2, 24), gap: I(e.gap, -1, 1e6, -1), near: S(e.near, 24), ld: I(e.ld, 0, 999, 0), bp: I(e.bp, 0, 99, 0), lb: S(e.lb, 24), ll: S(e.ll, 24), hn: S(e.hn, 24),
          ps: I(e.ps, 0, 999, 0), wet: I(e.wet, 0, 1, 0), sc: I(e.sc, 0, 99, 0), fl: I(e.fl, 0, 1, 0), rv: S(e.rv, 24), rp: I(e.rp, 0, 99, 0), mt: S(e.mt, 24), mp: I(e.mp, 0, 99, 0), pt: I(e.pt, 0, 9999, 0), cb: I(e.cb, 0, 99, 1), ca: I(e.ca, 1, 99, 1), cg: I(e.cg, 0, 99999, 0), cl: S(e.cl, 24), mi: /^(w1|p1|w10|w25|w50|r50|r100)$/.test(e.mi) ? e.mi : '', sw: I(e.sw, 0, 99, 0), sp: I(e.sp, 0, 99, 0), nx: S(e.nx, 48), ne: ev(e.ne), q, x }); }
    }
    return O;
  }
  return { race, season, kind, title, text, latest, san, MAXR, MAXS };
})();

Object.assign(Game, {
  /* la page Journal : l'article choisi à gauche (le dernier au départ), les autres éditions à droite */
  journalPanel(L, R) {
    const c = this.career, A = (c.jr || []).slice().reverse(), e = A.find((x) => x.q === this.jSel) || A[0];
    $('pnTitle').textContent = T('JOURNAL'); $('pnSub').textContent = T('L\'histoire de ta carrière, saison après saison.');
    const old = c.story.log.slice().reverse().map((x) => { const b = STORY.find((q) => q.id === x.id); return b ? '<div class="pcard"><h3>S' + x.season + ' · ' + escH(T(b.title)).toUpperCase() + '</h3><div class="jold">' + escH(T(b.text, x.p)) + '</div></div>' : ''; }).join('');
    if (!e) { L.innerHTML = '<div class="pcard"><div class="note">' + T(HT('La première édition sort après ta prochaine course.', 'The first edition comes out after your next race.')) + '</div></div>'; R.innerHTML = old; return; }
    const box = (a, b) => '<div><b>' + a + '</b><small>' + b + '</small></div>', S = e.k === 's';
    const nums = S ? box(ord(e.r), T('Championnat')) + box(e.w, T(e.w > 1 ? 'Victoires' : 'Victoire')) + box(e.pd, T(e.pd > 1 ? 'Podiums' : HT('Podium', 'Podium'))) + box(e.pt, T('Points'))
      : box(e.g ? ord(e.g) : '—', T('Départ')) + box(e.out ? T(e.out === 4 ? 'DSQ' : 'ABD') : ord(e.p), T('Arrivée')) + box('+' + e.pt, T('Points')) + box(ord(e.ca), T('Championnat'));
    L.innerHTML = '<article class="gaz"><div class="gzm">' + T(HT('La Gazette du paddock', 'The Paddock Gazette')) + '</div><div class="gzd"><span>' + T('Saison {s}', { s: e.s }) + (S ? '' : ' · ' + T(HT('Manche {n}', 'Round {n}'), { n: e.r })) + '</span><span>' + (S ? T(HT('Édition spéciale', 'Special edition')) : escH(T(e.v))) + '</span></div>' +
      '<h2>' + escH(Journal.title(c, e)) + '</h2><div class="gzn">' + (S || !e.t ? '' : trackSvg(e.t, 'trk')) + nums + '</div>' + Journal.text(c, e).map((p) => '<p>' + escH(p) + '</p>').join('') + '<div class="gzs">' + T(HT('Lou Mercier, au bord de la piste', 'Lou Mercier, trackside')) + '</div></article>';
    R.innerHTML = '<h3 class="sech" style="margin-top:0">' + T(HT('ÉDITIONS PRÉCÉDENTES', 'BACK ISSUES')) + '</h3><div class="gzl">' + A.map((x) => '<div class="gze' + (x === e ? ' on' : '') + (x.k === 's' ? ' bil' : '') + '" data-pn="jr:' + x.q + '" role="button"><small>S' + x.s + (x.k === 's' ? ' · ' + T(HT('Bilan', 'Review')) : ' · M' + x.r + ' · ' + escH(T(x.v))) + '</small><b>' + escH(Journal.title(c, x)) + '</b></div>').join('') + '</div>' + old;
  },
  /* écran d'arrivée : le titre du lendemain, une seule ligne */
  resJournal() {
    const r = this.report, rg = $('resGains'), c = this.mode === 'career' && this.career; if (!r || !r.journal || !c || !c.jr) return;
    const e = c.jr.find((x) => x.q === r.journal.q); if (!e || rg.querySelector('.jline')) return;
    rg.insertAdjacentHTML('afterbegin', '<div class="jline"><small>' + T(HT('La Gazette du paddock', 'The Paddock Gazette')) + '</small><b>' + escH(Journal.title(c, e)) + '</b></div>');
  }
});

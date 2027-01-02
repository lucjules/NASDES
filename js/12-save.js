'use strict';
/* =====================================================================
   9a. SAUVEGARDE (localStorage, tolérante aux erreurs), PRIX, CONTRATS DE SPONSORS
   ===================================================================== */
const fmtMoney = (n) => { const v = String(Math.round(n)); return I18N.lang === 'en' ? '€' + v.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : v.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0€'; };          // l'euro, pas le dollar (jeu en français) : « 12 500 € »
const pct1 = (x) => dec(x, 1);          // B45 : virgule en français, point en anglais
const upgradePrice = (cat, level) => Math.round(CFG.eco.up[cat].base * Math.pow(CFG.eco.up[cat].grow, level) / 50) * 50;   // prix du passage de `level` à `level + 1`

const TT_MAX = 600, TT_GHOST = 40;          // contre-la-montre : temps gardés (un par catégorie et version de circuit), et fantômes
const Save = (() => {
  /* OVALIA 2 : un seul joueur. Réglages, touches, trophées, livrée et catégories débloquées sont communs ;
     les carrières forment une liste (60 au plus, MAX_CAREERS) ; la course rapide garde sa propre mémoire.
     Nouvelle clé : les anciennes sauvegardes (profils v2) ne sont pas reprises. */
  const KEY = CFG.brand.key, MAX_CAREERS = 60;
  const OPT_MAX = { aidHint: 1, manHint: 1, laps: 7, dmg: 2, units: 1, quality: 7, autoLv: 7, autoTop: 7, qv: 4, hudv: 2, ckhud: 1, draw: 2, fpsCap: 2, formation: 1, qualyFmt: 3, qdur: 1, practice: 2, pracV: 1, feAtk: 3, relay: 1, redflag: 1, limits: 1, vif: 1, ballast: 1, revgrid: 1, teamOrders: 1, aiAdapt: 1, chaos: 2, clutch: 1, battery: 1, showFps: 1, fxBlur: 1, fxDof: 1, fxVig: 1, fxGrade: 1, fxBloom: 1, r2: 1, vol: 100, vv: 1, vib: 1, map: 1, cam: 6, camv: 1, mirror: 2, radio: 2, cast: 2, cv: 1, chat: 2, music: 1, gearbox: 1, sfx: 2, skill: 100, qualy: 1, stages: 1, pitmode: 1, pitgame: 1,       // options : indices dans les listes du menu RÉGLAGES
    assist: 2, brakeA: 2, abs: 1, tc: 2, rline: 2, esp: 2, autogas: 1, hint: 1, sens: 4, dead: 3, ret: 2, kcurve: 2, scheme: 4, hand: 1, tsize: 3, topac: 2, hud: 2, coach: 1,
    lang: 2, tilt: 1, tiltk: 2, tiltinv: 1, padk: 2, phys: 1, track: TRACK_ORDER.length - 1, weather: 3, disc: DISCIPLINES.length - 1, spot: 1, delta: 1, tyres: 1, relative: 1, tower: 1, twGap: 3, chrono: 1, drs: 2, p2p: 1, cb: 2, txt: 2, motion: 1, onehand: 1, veng: 100, vfx: 100, vvent: 100, vmus: 100, vvoice: 100, vrate: 2, racemusic: 1, msgs: 1, press: 2,
    ffb: 5, ffbv: 3, ffbi: 1, vibHit: 3, vibKerb: 3, vibLand: 3, vibGear: 3, vibAlert: 3, station: 6, wheelang: 2, startLock: 1, startV: 1, formV: 1, scHold: 1, galaQ: 1, prep: 1, tvintro: 2, tvgfx: 1, irep: 2, flash: 5, carmap: 2, mouse: 1, mousek: 4, mousebtn: 1 };          // audit 7 : feux libres au départ arrêté, pas de dépassement sous voiture de sécurité          // OVALIA 3 lot 9 : vibrations par type, station de radio, rotation du volant tactile
  const KEY_ACTIONS = ['left', 'right', 'gas', 'brake', 'hand', 'pit', 'cam', 'look', 'reset', 'pause', 'mirror', 'gearUp', 'gearDown', 'flash', 'boost', 'report', 'horn', 'mUp', 'mDown', 'mLeft', 'mRight', 'mOk'];       // touches remappables
  const coarse = () => { try { return !!(window.matchMedia && matchMedia('(pointer: coarse)').matches); } catch (e) { return false; } };
  const sysMotion = () => { try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ? 1 : 0; } catch (e) { return 0; } };          // B68
  const optDefaults = () => ({ views: [], aidHint: 0, manHint: 0, laps: 1, dmg: 1, units: 0, quality: 0, autoLv: 0, autoTop: 0, qv: 4, hudv: 2, ckhud: 0, draw: 2, fpsCap: coarse() ? 1 : 2, formation: 1, formV: 1, qdur: 0, practice: 0, pracV: 1, feAtk: 0, relay: 1,          // tactile : 60 i/s par défaut (batterie) ; réglable dans Graphismes
    qualyFmt: 3, redflag: 1, limits: 1, vif: 1, ballast: 0, revgrid: 0, teamOrders: 1, aiAdapt: 0, chaos: 1, clutch: 0, battery: 0, showFps: 0, fxBlur: 1, fxDof: 1, fxVig: 1, fxGrade: 1, fxBloom: 1, r2: 1, vol: 60, vv: 1, vib: 1, map: 1, cam: 0, camv: 1, mirror: 0, radio: 2, cast: 2, cv: 1, chat: 2, music: 1, gearbox: 0, sfx: 1, skill: 50, qualy: 1, stages: 1, pitmode: 1, pitgame: 1,
    assist: 1, brakeA: 1, abs: 1, tc: 2, rline: 0, esp: 1, autogas: 0, hint: 0, sens: 2, dead: 0, ret: 1, kcurve: 0, scheme: 0, hand: 0, tsize: 1, topac: 1, hud: 1, coach: 1,
    lang: 0, tilt: 0, tiltk: 1, tiltinv: 0, padk: 1, phys: 0, track: 1, weather: 0, disc: 0, spot: 1, delta: 1, tyres: 0, relative: 0, tower: 0, twGap: 0, chrono: 0, drs: coarse() ? 1 : 2, p2p: 1, cb: 0, txt: 0, motion: sysMotion(), onehand: 0, veng: 100, vfx: 100, vvent: 100, vmus: 60, vvoice: 100, vrate: 1, racemusic: 0, msgs: 1, press: 1,          // B31 : « Complet » tient sa promesse (Messages : Tous)
    ffb: 3, ffbv: 2, ffbi: 0, vibHit: 2, vibKerb: 1, vibLand: 2, vibGear: 0, vibAlert: 1, station: 0, wheelang: 1, startLock: 1, startV: 1, scHold: 1, galaQ: 0, prep: 1, tvintro: 2, tvgfx: 1, irep: 1, flash: 2, carmap: 1, mouse: 0, mousek: 2, mousebtn: 0 });          // lot 10 (plan 2027) : galaQ, question du gala (réglage développeur, ?debug=1)
  const garage = () => ({ money: CFG.eco.startMoney, up: { engine: 0, tires: 0, body: 0, crew: 0 }, br: { engine: 0, tires: 0, body: 0, crew: 0 }, setup: setupDefaults(), setups: {}, raceNo: 1, stats: { races: 0, wins: 0, podiums: 0, dnf: 0, passes: 0, earned: 0, bestLap: 0 } });
  const careerDefaults = () => { const o = careerBase(); o.cars = { std: { up: o.up, br: o.br } }; if (typeof CareerLife !== 'undefined') Object.assign(o, CareerLife.defaults()); if (typeof Career4 !== 'undefined') Object.assign(o, Career4.defaults()); return o; };
  const careerBase = () => Object.assign(garage(), typeof Career2 !== 'undefined' ? Career2.defaults() : {}, {
    id: '', cat: 'stock', created: 0, played: 0, hall: [], skill: 50, seasonLen: 1, raceLen: 1, ez: 0, rules: sanRules(null), aids: { assist: -1, brakeA: -1, autogas: -1, hint: -1 }, aidsV: 1, car: 'std', owned: ['std'], cars: {}, debt: 0, crisis: 0, crisisYears: 0, bankruptions: 0, repPen: { n: 0, last: null },
    started: false, level: 1, phys: 0, seed: 1, ecoV: 4, prio: 0, boss: null, t: null, inv: null, perso: null, season: 1, div: 0, sid: 1, round: 0, rival: 1,
    table: {}, hist: [], contract: null, coach: { adj: 0, form: [] }, last: null, summary: null,
    drivers: {}, tr: TEAMS.map((t) => t.base), team: 1, contractLeft: 0, salary: 0, sat: 60, rep: 10, offers: [], news: [], legends: [], story: { seen: {}, log: [], pending: [] }, records: {}, totals: { races: 0, wins: 0, podiums: 0, dnf: 0, titles: 0, laps: 0 }, rd: { aero: 0, engine: 0, chassis: 0, rel: 0, focus: 'engine', proj: [], fac: 0, reg: null }, staff: { eng: 0, tech: 0 } });
  const metaDefaults = () => ({ mdl: {}, sec: {}, kit: {}, cs: {}, ach: {}, medals: {}, medalCfg: {}, cnt: { races: 0, wins: 0, podiums: 0, laps: 0, passes: 0, rival: 0, vmax: 0 }, paint: { c: 0, a: 0, num: 24, pat: 1, bc: -1, ac: -1, font: 0, ncol: 0, rim: 0, wing: 0, logo: -1, z3: -1, rimSt: 0, tyre: 0, neon: -1, lamp: 0, lampC: 0xffffff, hc1: -1, hc2: -1, hpat: 0, suit: -1, glv: -1, gst: 0, npos: 0, nout: 0, nsh: 0, snd: 0, stk: [] }, livs: { cat: {}, slots: [] }, klass: 0, tuto: 0, circ: [], teams: {},
    unlock: { cats: (typeof CATEGORIES !== 'undefined' ? CATEGORIES : []).filter((k) => k.open).map((k) => k.id) } });
  /* course rapide : sa propre configuration (catégorie, circuit, durée, niveau des IA, règles, aides pour la course), ses favoris, ses records */
  const QTABS = ['race', 'duo', 'tt', 'elim', 'duel', 'fun', 'party', 'hall'];          // modes qu'on peut reprendre ou garder en favori
  const SKIES = ['day', 'hot', 'dusk', 'night', 'grey'];
  const RULESETS = { simple: { qualy: 0, stages: 0, pitmode: 1, pitgame: 0, yellow: 0, pen: 0, fail: 0 }, full: { qualy: 1, stages: 1, pitmode: 1, pitgame: 1, yellow: 1, pen: 1, fail: 1 } };
  const QUICK_DEF = () => ({ cat: 'stock', track: 'inter', laps: 1, skill: 50, start: 0, field: 0, weather: 1, sky: 'day', dmg: 1, phys: 0, rules: 'full',          // B28 : nouveau profil = Complet, comme les qualifications des Réglages
    qualy: 1, stages: 1, pitmode: 1, pitgame: 1, yellow: 1, pen: 1, fail: 1, assist: -1, brakeA: -1, autogas: -1, hint: -1, duoAi: 1, ghost: 1, ttLaps: 5, duoN: 2, wear: 0, mstop: 1, mstopV: 1, tyre: 0, stype: 0, aggr: 0, cu: 0, same: 0, cgen: 0, tm: 0, seat: 1 });
  const QK = ['skill', 'phys', 'weather', 'laps', 'dmg', 'qualy', 'stages', 'pitmode', 'pitgame'], QA = ['assist', 'brakeA', 'autogas', 'hint'], QR = ['qualy', 'stages', 'pitmode', 'pitgame', 'yellow', 'pen', 'fail'];
  let ok = true, box = null, draft = null, over = {}, truncated = 0;          // carrières au-delà de 60 écartées à la lecture (signalé à l'écran, jamais en silence)
  const num = (x, a, b, d) => (typeof x === 'number' && isFinite(x) ? clamp(Math.round(x * 1000) / 1000, a, b) : d);
  const int = (x, a, b, d) => Math.round(num(x, a, b, d));
  const str = (x, n, d) => (typeof x === 'string' ? x.slice(0, n).replace(/[<>"`]/g, '') : d);      // pas de balises ni de guillemets dans les noms : plusieurs écrans les insèrent tels quels dans le HTML (audit : sauvegarde importée = injection possible)
  function sanGarage(o, d) {
    o.money = num(d.money, 0, 1e9, o.money); o.raceNo = int(d.raceNo, 1, 9999, 1);
    const sanSet = (src, dst) => { for (const k in dst) dst[k] = k === 'comp' ? int(src[k], 0, COMP.length - 1, 1) : k === 'fuel' ? int(src[k], 1, 10, 10) : int(src[k], -5, 5, 0); return dst; };
    if (d.setup && typeof d.setup === 'object') sanSet(d.setup, o.setup);
    if (d.setups && typeof d.setups === 'object') { let n = 0; for (const t in d.setups) if (TRACKS[t] && d.setups[t] && typeof d.setups[t] === 'object' && n++ < 120) o.setups[t] = sanSet(d.setups[t], setupDefaults()); }          // lot 7 : un réglage par circuit (ingénieur)
    for (const k of ['engine', 'tires', 'body', 'crew']) { o.up[k] = int(d.up && d.up[k], 0, CFG.eco.maxLevel, 0); o.br[k] = int(d.br && d.br[k], 0, 2, 0); if (o.up[k] < 3) o.br[k] = o.up[k] === 2 ? o.br[k] : 0; }
    if (d.stats && typeof d.stats === 'object') for (const k in o.stats) o.stats[k] = num(d.stats[k], 0, 1e9, 0);
  }
  /* ---------- REFONTE R0 · SAUVEGARDE v4 ----------
     Deux blocs neufs, prêts pour la refonte (docs/PLAN_REFONTE.md) ; aucun champ v3 n'est retiré ni modifié.
     - carrière.dc (carrière pilote, lot R5) : équipe, contrat, statut, reconnaissance par équipe, points de développement,
       programmes d'essais faits, statistiques par saison, et `legacy` : ce qu'était la carrière avant la refonte
       (propriétaire d'écurie, mode manager, saison d'histoire), pour la conversion du lot R5.
     - box.garage (garage, lot R11) : éléments cosmétiques possédés, équipés, codes de livrée enregistrés.
     v7 (docs/SAUVEGARDE.md) : carrière.rt (nouvelle carrière, 13u-palmares.js), box.hall (palmarès des carrières arrêtées), meta.lv, meta.et, meta.ct
     (niveau de joueur, étoiles, comptes par catégorie : 13t-niveau.js).
     Une sauvegarde v3 est convertie à la lecture ; sa copie brute est gardée une fois pour toutes sous KEY + '.v3'. */
  const SAVE_V = 7, GARAGE_SLOTS = ['livery', 'rims', 'helmet', 'suit', 'gloves', 'number', 'font'];
  function sanDc(c, o) {
    const NT = typeof TEAMS !== 'undefined' ? TEAMS.length : 10, d = c && c.dc && typeof c.dc === 'object' ? c.dc : null;
    if (!d) {                          // v3 -> v4 : déduit de la carrière existante
      const base = Math.round(clamp(o.rep, 0, 100) * 0.5), recog = []; for (let i = 0; i < NT; i++) recog.push(base);
      recog[o.team] = Math.round(clamp((o.rep + o.sat) / 2, 0, 100));
      return { team: o.team, years: o.contractLeft, salary: o.salary, status: 1, recog, dev: { pts: 0, spent: 0 }, seasons: [],
        legacy: { owner: o.owner ? { name: o.owner.name, since: o.owner.since, mate: o.owner.mate } : null, mgr: !!o.mgr, story: o.storySlot || '', from: 3 }, goal: null, h2h: null, ladder: '', poles: null };
    }
    const lg = d.legacy && typeof d.legacy === 'object' ? d.legacy : {};
    const own = lg.owner && typeof lg.owner === 'object' ? { name: str(lg.owner.name, 28, 'Racing'), since: int(lg.owner.since, 1, 999, 1), mate: int(lg.owner.mate, 0, CFG.race.cars - 1, 0) } : null;
    const recog = []; for (let i = 0; i < NT; i++) recog.push(int(Array.isArray(d.recog) ? d.recog[i] : 0, 0, 100, Array.isArray(d.recog) && i >= d.recog.length ? 10 : 0));          // audit 8 (lot A3) : écuries ajoutées, reconnaissance de départ
    const seasons = Array.isArray(d.seasons) ? d.seasons.slice(-60).filter((x) => x && typeof x === 'object').map((x) => ({ season: int(x.season, 1, 999, 1), cat: str(x.cat, 12, ''), team: int(x.team, 0, NT - 1, 0),
      races: int(x.races, 0, 99, 0), wins: int(x.wins, 0, 99, 0), pods: int(x.pods, 0, 99, 0), poles: int(x.poles, 0, 99, 0), rank: int(x.rank, 0, 99, 0), pts: int(x.pts, 0, 99999, 0) })) : [];
    return { team: int(d.team, 0, NT - 1, o.team), years: int(d.years, 0, 5, 0), salary: int(d.salary, 0, 1e7, 0), status: int(d.status, 1, 2, 1), recog,
      dev: { pts: int(d.dev && d.dev.pts, 0, 1e6, 0), spent: int(d.dev && d.dev.spent, 0, 1e7, 0) }, seasons,
      legacy: { owner: own, mgr: lg.mgr === true, story: typeof lg.story === 'string' && /^h[a-z0-9]{4,24}$/.test(lg.story) ? lg.story : '', from: int(lg.from, 3, SAVE_V, SAVE_V) },
      /* R5 : objectif d'écurie, duel avec le coéquipier, filière, poles de la saison */
      goal: d.goal && typeof d.goal === 'object' && ['top', 'beat', 'win', 'pods'].includes(d.goal.id) ? { id: d.goal.id, n: int(d.goal.n, 1, 30, 1) } : null,
      h2h: d.h2h && typeof d.h2h === 'object' ? { s: int(d.h2h.s, 1, 999, 1), q: [0, 1].map((i) => int(Array.isArray(d.h2h.q) ? d.h2h.q[i] : 0, 0, 99, 0)), r: [0, 1].map((i) => int(Array.isArray(d.h2h.r) ? d.h2h.r[i] : 0, 0, 99, 0)) } : null,
      ladder: ['mono', 'elec', 'ovale', 'endu', 'terre', 'libre'].includes(d.ladder) ? d.ladder : '', poles: d.poles && typeof d.poles === 'object' ? { s: int(d.poles.s, 1, 999, 1), n: int(d.poles.n, 0, 99, 0) } : null };
  }
  function sanGarage4(g) {
    const o = { own: [], equip: {}, codes: [], credits: 0 }; if (!g || typeof g !== 'object') return o;
    const ID = /^[a-z0-9_]{1,32}$/;
    o.credits = int(g.credits, 0, 1e7, 0);          // R5 : crédits cosmétiques (argent des anciennes carrières converti)
    if (Array.isArray(g.own)) o.own = g.own.filter((x, i, a) => typeof x === 'string' && ID.test(x) && a.indexOf(x) === i).slice(0, 600);
    if (g.equip && typeof g.equip === 'object') for (const k of GARAGE_SLOTS) if (typeof g.equip[k] === 'string' && ID.test(g.equip[k])) o.equip[k] = g.equip[k];
    if (Array.isArray(g.codes)) o.codes = g.codes.filter((x) => x && typeof x === 'object' && typeof x.code === 'string' && /^[A-Za-z0-9+/=_-]{1,600}$/.test(x.code)).slice(0, 30).map((x) => ({ name: str(x.name, 24, ''), code: x.code }));
    return o;
  }
  function sanCareer(c) {          // la carrière est la partie la plus fragile : tout est borné et typé
    const o = careerDefaults();
    if (!c || typeof c !== 'object') return o;
    sanGarage(o, c);
    o.id = /^[a-z0-9]{4,24}$/.test(c.id) ? c.id : ''; o.cat = typeof CATEGORIES !== 'undefined' && CATEGORIES.some((k) => k.id === c.cat) ? c.cat : 'stock';
    o.created = num(c.created, 0, 1e14, 0); o.played = num(c.played, 0, 1e14, 0);
    { const k = typeof c.storyKey === 'string' && /^[a-z][a-z0-9]{0,3}$/.test(c.storyKey) ? c.storyKey : '', sl = k && typeof c.storySlot === 'string' && /^h[a-z0-9]{4,24}$/.test(c.storySlot) ? c.storySlot : ''; if (sl) { o.storyKey = k; o.storySlot = sl; } }          // R6 : lus seulement pour la migration v6 (sanBox les retire)          // plan 2027, lot 6 : saison d'une histoire (15zq-histoire.js)          // lot 8 : toutes les étapes des voies (a1, a5r…) ; la clé est vérifiée ensuite contre HIST_SEASONS (15zq)
    o.started = c.started === true; o.level = int(c.level, 0, 2, 1); o.phys = physNo(c.phys); o.seed = int(c.seed, 1, 2147483646, 1);
    o.season = int(c.season, 1, 999, 1); o.div = int(c.div, 0, CFG.career.divs.length - 1, 0); o.sid = int(c.sid, 1, 99, 1); o.round = int(c.round, 0, 39, 0);   // une saison terminée est toujours « fermée » (round remis à 0) : jamais 6/6 en attente
    o.rival = int(c.rival, 1, CFG.race.cars - 1, 1);
    o.inRace = c.inRace && typeof c.inRace === 'object' ? { round: int(c.inRace.round, 0, 39, 0), spent: int(c.inRace.spent, 0, 1e8, 0) } : null;          // course de carrière en cours (audit 6 : un rechargement rend l'argent dépensé pendant la course)
    for (let id = 0; id < CFG.race.cars; id++) { const t = c.table && c.table[id]; o.table[id] = { p: int(t && t.p, 0, 99999, 0), w: int(t && t.w, 0, 99, 0), t: int(t && t.t, 0, 99, 0), d: int(t && t.d, 0, 99, 0) }; }
    if (Array.isArray(c.hist)) for (const h of c.hist.slice(-60)) if (h && typeof h === 'object') o.hist.push({ season: int(h.season, 1, 999, 1), div: int(h.div, 0, CFG.career.divs.length - 1, 0), rank: int(h.rank, 1, 99, 1), pts: int(h.pts, 0, 99999, 0), prize: int(h.prize, 0, 1e9, 0), res: h.res === 'promo' || h.res === 'releg' ? h.res : 'stay' });
    const k = c.contract;
    if (k && typeof k === 'object' && CFG.career.contracts.some((x) => x.id === k.id)) o.contract = Career.mkContract({ id: k.id, brand: Marques.clean(str(k.brand, 30, 'Sponsor')), target: int(k.target, 0, 999, 1), reward: int(k.reward, 0, 1e7, 0) });
    if (c.coach && typeof c.coach === 'object') { o.coach.adj = num(c.coach.adj, -CFG.career.coach.cap, CFG.career.coach.cap, 0); if (Array.isArray(c.coach.form)) o.coach.form = c.coach.form.slice(-3).map((x) => num(x, 0, 1, 0.5)); }
    if (c.last && typeof c.last === 'object') o.last = { rank: int(c.last.rank, 0, 99, 0), pts: int(c.last.pts, 0, 99999, 0), venue: str(c.last.venue, 40, '') };
    const m = c.summary;
    if (m && typeof m === 'object') {
      o.summary = { broke: m.broke === true, debt: int(m.debt, 0, 1e9, 0), season: int(m.season, 1, 999, 1), div: int(m.div, 0, CFG.career.divs.length - 1, 0), rank: int(m.rank, 1, 99, 1), pts: int(m.pts, 0, 99999, 0), prize: int(m.prize, 0, 1e9, 0), promo: int(m.promo, 0, 1e9, 0),
        res: m.res === 'promo' || m.res === 'releg' ? m.res : 'stay', cOk: m.cOk === true, cId: CFG.career.contracts.some((x) => x.id === m.cId) ? m.cId : '', cTarget: int(m.cTarget, 0, 999, 0), cBrand: str(m.cBrand, 30, ''), cReward: int(m.cReward, 0, 1e7, 0),
        top: Array.isArray(m.top) ? m.top.slice(0, CFG.race.cars).map((r) => ({ id: int(r && r.id, 0, CFG.race.cars - 1, 0), p: int(r && r.p, 0, 99999, 0), w: int(r && r.w, 0, 99, 0), n: str(r && r.n, 24, '') })) : [], mate: str(m.mate, 24, '') };
      o.summary.crisis = int(m.crisis, 0, 3, 0); o.summary.crisisYears = int(m.crisisYears, 0, 9, 0); o.summary.debtAfter = int(m.debtAfter, 0, 1e9, 0);
      { const W = m.bankruptWarn && typeof m.bankruptWarn === 'object' ? m.bankruptWarn : null;
        o.summary.bankruptWarn = W ? { debt: int(W.debt, 0, 1e9, 0), unit: int(W.unit, 0, 1e9, 0), ratio: num(W.ratio, 0, 99, 0), limit: int(W.limit, 0, 1e9, 0), years: int(W.years, 0, 9, 0) } : null;
        const B = m.bankrupt && typeof m.bankrupt === 'object' ? m.bankrupt : null;
        o.summary.bankrupt = B ? { team: str(B.team, 28, ''), value: int(B.value, 0, 1e9, 0), sold: int(B.sold, 0, 1e9, 0), debt: int(B.debt, 0, 1e9, 0), paid: int(B.paid, 0, 1e9, 0),
          writtenOff: int(B.writtenOff, 0, 1e9, 0), bonus: int(B.bonus, 0, 1e9, 0), cash: int(B.cash, 0, 1e9, 0), salary: int(B.salary, 0, 1e7, 0) } : null; }
      if (Array.isArray(m.teams)) { o.summary.teams = m.teams.slice(0, TEAMS.length).map((r) => ({ t: int(r && r.t, 0, TEAMS.length - 1, 0), p: int(r && r.p, 0, 99999, 0), w: int(r && r.w, 0, 99, 0) })); o.summary.mt = int(m.mt, -1, TEAMS.length - 1, -1); }          // audit 8 (lot A3) : constructeurs
      if (typeof Inter !== 'undefined') Inter.sanSm(m, o.summary);          // audit 8 (lot J) : statut, duel, objectif, comptes, voiture, hiérarchie
    }
    sanMetaCareer(c, o); Career2.sanitize(c, o); o.hall = Career2.sanHall(c.hall);
    /* OVALIA 2 : règles et niveau propres à la carrière, voitures (améliorations par voiture), dette */
    o.skill = int(c.skill, 0, 100, 50); o.seasonLen = int(c.seasonLen, 0, 2, 1); o.raceLen = int(c.raceLen, 0, 2, 1); o.ez = int(c.ez, 0, 1, 0); o.calC = c.calC ? int(c.calC, 1, 1000, 1) : o.round > 0 || c.wk ? o.season + 1 : o.season; o.calS = c.calS ? int(c.calS, 1, 1000, 1) : o.round > 0 || c.wk ? o.season + 1 : o.season; o.calG = c.calG ? int(c.calG, 1, 1000, 1) : o.round > 0 || c.wk ? o.season + 1 : o.season; o.calV = c.calV ? int(c.calV, 1, 1000, 1) : o.round > 0 || c.wk ? o.season + 1 : o.season;          // calendrier varié : dès la saison suivante si celle-ci est commencée
    if (typeof c.era === 'string' && Epoques.has(Epoques.catOf(c.era))) o.era = c.era;          // époque de départ ; absente : celle par défaut
    o.rules = sanRules(c.rules); o.debt = int(c.debt, 0, 1e9, 0); o.crisis = int(c.crisis, 0, 3, 0); o.ageCarry = num(c.ageCarry, 0, 2, 0);
    /* v7 : saisons de crise grave, faillites vécues, marque des reports de pénalité en carrière. Migration idempotente :
       absents (ancienne sauvegarde) ils valent 0 / marque vide ; relus, ils sont bornés et réécrits à l'identique. */
    o.crisisYears = int(c.crisisYears, 0, 9, 0); o.bankruptions = int(c.bankruptions, 0, 99, 0);
    { const rp = c.repPen && typeof c.repPen === 'object' ? c.repPen : null, L = rp && rp.last && typeof rp.last === 'object' ? rp.last : null;
      o.repPen = { n: int(rp && rp.n, 0, 9999, 0), last: L ? { season: int(L.season, 1, 999, 1), round: int(L.round, 0, 39, 0), cat: str(L.cat, 12, ''), track: str(L.track, 24, ''),
        why: str(L.why, 16, ''), k: ['s', 'f', 'dt', 'sg', 'tail', 'demote'].includes(L.k) ? L.k : 's', s: num(L.s, 0, 999, 0), credit: num(L.credit, 0, 999, 0),
        restored: L.restored === 'full' ? 'full' : 'partial', at: str(L.at, 32, '') } : null };
      if (!o.repPen.n) o.repPen.last = null; }
    if (c.aids && typeof c.aids === 'object') { for (const k of QA) o.aids[k] = int(c.aids[k], -1, OPT_MAX[k], -1); if (c.aids.brakeA == null && o.aids.assist >= 0) o.aids.brakeA = o.aids.assist; }          // B26 : ancienne ligne unique, le freinage garde la valeur qu'il avait
    o.aidsV = c.aidsV === 1 ? 1 : 0;          // 0 : carrière d'avant la correction des aides d'histoire (voir sanBox)
    const MODELS = typeof CAR_MODELS !== 'undefined' ? CAR_MODELS.map((m) => m.id) : ['std'];
    o.owned = Array.isArray(c.owned) ? c.owned.filter((id, i, a) => MODELS.includes(id) && a.indexOf(id) === i) : ['std']; if (!o.owned.includes('std')) o.owned.unshift('std');
    if (c.cars && typeof c.cars === 'object') for (const id of MODELS) { const x = c.cars[id]; if (x && typeof x === 'object') { const g = garage(); sanGarage(g, { up: x.up, br: x.br }); o.cars[id] = { up: g.up, br: g.br }; } }
    o.car = MODELS.includes(c.car) ? c.car : 'std';
    if (!o.cars[o.car]) o.cars[o.car] = { up: o.up, br: o.br };       // carrière d'avant les voitures : ses améliorations vont sur la voiture actuelle
    o.up = o.cars[o.car].up; o.br = o.cars[o.car].br;                  // améliorations de la voiture choisie (même objet)
    if (typeof Inter !== 'undefined') Inter.san(c, o);                   // audit 8 (lot J) : voitures rangées à chaque écurie, comptes de la saison, générations, agent
    if (typeof CareerLife !== 'undefined') CareerLife.sanitize(c, o);      // vie de carrière : école, offres, épreuves annexes, objectifs
    if (typeof Career4 !== 'undefined') Career4.sanitize(c, o);            // 2e époque : technique, réseau, presse, mercato, relève, manager, série parallèle
    o.dc = sanDc(c, o);                                                   // refonte R0 : bloc de la carrière pilote (v4)
    o.boss = Patron.san(c.boss, c.rd, c.rep);                                          // audit 8 (lot G) : l'écurie du pilote-patron
    if (o.boss && (o.owner || o.storySlot)) o.boss = null; if (o.boss) { o.boss.t = o.team = o.dc.team; }          // jamais deux écuries à soi ; la place de l'écurie est celle du pilote
    Career2.migrateFans(o, o.boss ? o.boss.fan : 0);          /* C10 v3 : fusion des deux compteurs fans, sans perte (voir 13c-career2.js) */
    if (o.boss && Passe.is(c.past)) o.past = c.past;          // le passé choisi à la création de l'écurie (15zzzo-creation.js)
    o.wk = typeof Weekend !== 'undefined' ? Weekend.san(c.wk) : null;          // refonte R4 : le week-end en cours (séances faites, grille, pénalités, parc fermé)
    o.rc = typeof Recit !== 'undefined' && c.rc ? Recit.san(c.rc, o.id) : null;          // refonte R6 : le récit de la carrière (scènes de l'histoire, relations, choix)
    o.jr = typeof Journal !== 'undefined' ? Journal.san(c.jr) : [];          // le journal : les faits de chaque course (15zzzf-journal.js)
    o.prio = int(c.prio, 0, Argent.PRIO.length - 1, 0); if (c.ecoV !== Argent.V) { Argent.migrate(o, c.ecoV); o.ecoV = Argent.V; }          // une seule fois : la version migrée est écrite (volet C)          // finitions, lot 4 : priorité de développement ; carrières d'avant la nouvelle échelle de l'argent (13n-argent.js)
    o.inv = Epreuves.san(c.inv);          // épreuves sur invitation (13p-epreuves.js)
    o.t = Temps.san(c.t, o); o.perso = Argent.sanPerso(c.perso); if (!c.t) Argent.onePurse(o, c.rd);          // le jour de la saison (13o-temps.js) ; ce que le pilote s'est offert ; carrières d'avant la monnaie unique
    o.ballast = {}; if (c.ballast && typeof c.ballast === 'object') for (const id of Object.keys(c.ballast).slice(0, 40)) { const kg = int(c.ballast[id], 0, 60, 0); if (kg && /^\d+$/.test(id)) o.ballast[id] = kg; }          // volet D : lest de succès tourisme de la manche suivante
    o.rr = Array.isArray(c.rr) ? c.rr.slice(0, 60).map((x) => [int(Array.isArray(x) ? x[0] : 0, 0, 99, 0), int(Array.isArray(x) ? x[1] : 0, 0, 9999, 0)]) : [];          // refonte R7 : résultat (place, points) de chaque manche de la saison
    if (typeof Route !== 'undefined') { const rt = Route.san(c.rt); if (rt) o.rt = rt; }          // v7 : route, étapes, époque et lignée de la nouvelle carrière ; absent : carrière d'avant
    return o;
  }
  function sanMetaCareer(c, o) {       // pilotes, écuries, histoire, palmarès, développement : tout est borné
    const NC = CFG.race.cars;
    if (c.drivers && typeof c.drivers === 'object') for (let id = 1; id < NC; id++) { const d = c.drivers[id]; if (d && typeof d === 'object') o.drivers[id] = { name: str(d.name, 24, 'Pilote'), age: int(d.age, 16, 60, 25), skill: num(d.skill, 0, 1, 0.5), pot: num(d.pot, 0, 1, 0.6), trait: TRAIT_IDS.includes(d.trait) ? d.trait : 'reg', aggr: num(d.aggr, 0, 1, 0.5), wins: int(d.wins, 0, 9999, 0), titles: int(d.titles, 0, 99, 0), starts: int(d.starts, 0, 99999, 0), grudge: num(d.grudge, 0, 10, 0), rookie: d.rookie === true }; }
    if (Array.isArray(c.tr) && c.tr.length && c.tr.length <= TEAMS.length) o.tr = TEAMS.map((t, i) => num(c.tr[i], 0.1, 1, t.base));          // audit 8 (lot A3) : 7 → 11 écuries, les nouvelles partent de leur force de base
    o.team = int(c.team, 0, TEAMS.length - 1, 1); o.contractLeft = int(c.contractLeft, 0, 3, 0); o.salary = int(c.salary, 0, 1e6, 0); o.sat = num(c.sat, 0, 100, 60); o.rep = num(c.rep, 0, 100, 10);
    if (Array.isArray(c.offers)) o.offers = c.offers.slice(0, 6).filter((f) => f && typeof f === 'object').map((f) => ({ team: int(f.team, 0, TEAMS.length - 1, 0), years: int(f.years, 1, 3, 1), salary: int(f.salary, 0, 1e6, 0), bonus: int(f.bonus, 0, 1e7, 0), renew: f.renew === true, status: int(f.status, 1, 2, 2), goal: f.goal && typeof f.goal === 'object' && typeof Pilote !== 'undefined' && Pilote.GOALS[f.goal.id] ? { id: f.goal.id, n: int(f.goal.n, 0, 99, 1) } : null,
      cat: typeof f.cat === 'string' && typeof CAT !== 'undefined' && CAT[f.cat] ? f.cat : '', kind: typeof f.kind === 'string' && /^[a-z]{0,8}$/.test(f.kind) ? f.kind : '', price: int(f.price, 0, 1e8, 0), neg: f.neg ? 1 : 0 }));          // audit 8 (lot J) : statut, objectif, catégorie et volant payant gardés (avant : perdus au rechargement, une offre de la catégorie au-dessus n'y faisait plus monter)
    if (Array.isArray(c.news)) o.news = c.news.slice(0, 6).filter((n) => n && n.k === 'retire' && n.p && typeof n.p === 'object').map((n) => ({ k: 'retire', p: { old: str(n.p.old, 24, ''), nu: str(n.p.nu, 24, ''), titles: int(n.p.titles, 0, 99, 0), wins: int(n.p.wins, 0, 9999, 0), age: int(n.p.age, 16, 70, 40) } }));
    if (Array.isArray(c.legends)) o.legends = c.legends.slice(-14).filter((l) => l && typeof l === 'object').map((l) => ({ name: str(l.name, 24, ''), titles: int(l.titles, 0, 99, 0), wins: int(l.wins, 0, 9999, 0), age: int(l.age, 16, 70, 40), season: int(l.season, 1, 999, 1) }));
    const sg = c.story;
    if (sg && typeof sg === 'object') {
      if (sg.seen && typeof sg.seen === 'object') for (const b of STORY) if (sg.seen[b.id]) o.story.seen[b.id] = int(sg.seen[b.id], 1, 999, 1);
      if (Array.isArray(sg.log)) o.story.log = sg.log.slice(-14).filter((e) => e && STORY.some((b) => b.id === e.id)).map((e) => { const p = {}; if (e.p && typeof e.p === 'object') for (const k of Object.keys(e.p).slice(0, 8)) { const v = e.p[k]; p[k.slice(0, 12)] = typeof v === 'number' ? num(v, -1e6, 1e6, 0) : str(String(v), 40, ''); } return { id: e.id, season: int(e.season, 1, 999, 1), round: int(e.round, 0, 9, 0), p }; });
    }
    if (c.records && typeof c.records === 'object') for (const id in TRACKS) { const r = c.records[id]; if (r && typeof r === 'object') o.records[id] = { t: num(r.t, 5, 600, 60), who: str(r.who, 24, ''), you: r.you === true, season: int(r.season, 1, 999, 1) }; }
    if (c.totals && typeof c.totals === 'object') for (const k in o.totals) o.totals[k] = int(c.totals[k], 0, 1e6, 0);
    if (c.rd && typeof c.rd === 'object') { for (const k of ['aero', 'engine', 'chassis']) o.rd[k] = int(c.rd[k], 0, RD_MAX, 0); o.rd.focus = ['aero', 'engine', 'chassis', 'rel'].includes(c.rd.focus) ? c.rd.focus : 'engine'; if (typeof Dev !== 'undefined') Dev.san(c.rd, o.rd); }          // finitions : fiabilité, projets, usine, règlement (13i-dev.js)
    if (c.staff && typeof c.staff === 'object') { o.staff.eng = int(c.staff.eng, 0, STAFF.max, 0); o.staff.tech = int(c.staff.tech, 0, STAFF.max, 0); }
    if (o.started && !Object.keys(o.drivers).length) Meta.init(Object.assign(o, { seed: o.seed }));          // carrière commencée sans pilotes : on les génère à partir de la graine
    else if (o.started && Object.keys(o.drivers).length < NC - 1) for (let id = 1; id < NC; id++) if (!o.drivers[id]) { const nd = Meta.rookie(mulberry32(o.seed + id)); o.drivers[id] = nd; }
    if (!o.tr.length) o.tr = TEAMS.map((t) => t.base);
  }
  function sanMeta(m) {                // commun à tout le jeu : trophées, médailles, compteurs, livrée, catégories débloquées
    const o = metaDefaults(); if (!m || typeof m !== 'object') return o;
    if (m.ach && typeof m.ach === 'object') for (const a of ACH) if (m.ach[a.id]) o.ach[a.id] = 1;
    if (m.medals && typeof m.medals === 'object') for (const k of Object.keys(m.medals).slice(0, 4000)) if (/^[a-z0-9]{2,6}:[a-z0-9_]{2,44}$/.test(k)) o.medals[k] = int(m.medals[k], 1, k.startsWith('ta:') || k.startsWith('dr:') ? 4 : 3, 1);
    if (m.medalCfg && typeof m.medalCfg === 'object') for (const k of Object.keys(m.medalCfg).slice(0, 4000)) if (/^[a-z0-9]{2,6}:[a-z0-9_]{2,44}$/.test(k) && typeof m.medalCfg[k] === 'string' && /^[a-z0-9 ]{1,40}$/.test(m.medalCfg[k])) o.medalCfg[k] = m.medalCfg[k];          /* C26 v3 : réglages de la médaille gardée */          // 2 lettres au moins : cup:gp, cup:gt, cup:rx, cup:fe (avant : ces médailles étaient perdues au rechargement)
    if (m.cnt && typeof m.cnt === 'object') for (const k in o.cnt) o.cnt[k] = num(m.cnt[k], 0, 1e7, 0);
    if (m.paint && typeof m.paint === 'object') { o.paint.c = int(m.paint.c, 0, PAINTS.length - 1, 0); o.paint.a = int(m.paint.a, 0, ACCENTS.length - 1, 0); o.paint.num = int(m.paint.num, 0, 99, 24);
      o.paint.pat = int(m.paint.pat, 0, LIVERY.PATTERNS.length - 1, 1); o.paint.bc = int(m.paint.bc, -1, 0xffffff, -1); o.paint.ac = int(m.paint.ac, -1, 0xffffff, -1); o.paint.font = int(m.paint.font, 0, LIVERY.FONTS.length - 1, 0);
      o.paint.ncol = int(m.paint.ncol, 0, LIVERY.NUMCOL.length - 1, 0); o.paint.rim = int(m.paint.rim, 0, LIVERY.RIMS.length - 1, 0); o.paint.wing = int(m.paint.wing, 0, LIVERY.WINGS.length - 1, 0); o.paint.logo = int(m.paint.logo, -1, MARQUES.length - 1, -1); if (typeof custPaint === 'function') custPaint(m.paint, o.paint); }
    o.kit = Argent.sanKit(m.kit);          // casques achetés en carrière (13n-argent.js)
    o.sec = Fiche.sane(m.sec);          // voitures secrètes trouvées (05sx-fiche.js)
    o.mdl = Modeles.san(m.mdl);          // modèle de voiture choisi dans chaque catégorie (05s-modeles.js)
    if (typeof custLivsSan === 'function') o.livs = custLivsSan(m.livs);          // livrées enregistrées (15q-custom.js)
    if (typeof circSan === 'function') circSan(m, o);          // circuits dessinés dans l'éditeur (15x-editor.js) : avant le reste, qui y fait référence (championnat, courses mémorisées)
    if (typeof modes4San === 'function') { modes4San(m, o); funSan(m, o); Soiree.san(m, o); }          // élimination et duels (15zzzh-modes4.js)
    if (typeof modes3San === 'function') modes3San(m, o);          // défis de la semaine, championnat sur mesure, mode histoire (15w-modes3.js)
    if (typeof laySan === 'function') o.lay = laySan(m.lay);          // disposition du HUD et des commandes tactiles (15u-ui3.js)
    if (typeof DriftJeu !== 'undefined') DriftJeu.san(m, o);          // drift : leçon, meilleures notes (15zzzs0-drift-jeu.js)
    if (typeof Ecuries !== 'undefined') o.teams = Ecuries.san(m.teams);          // audit 8 (lot G) : écuries renommées et repeintes
    if (m.mir && typeof m.mir === 'object') { o.mir = {}; for (const k in m.mir) if (/^[a-z0-9]{2,20}$/.test(k) && TRACKS[k]) o.mir[k] = 1; }          // miroirs gagnés, circuit par circuit (05se-versions.js)
    o.klass = int(m.klass, 0, CAR_CLASSES.length - 1, 0); o.tuto = int(m.tuto, 0, 2, 0); if (m.cmd) o.cmd = int(m.cmd, 1, 2, 1);
    o.sflags = {}; if (m.sflags && typeof m.sflags === 'object') for (const k of Object.keys(m.sflags).slice(0, 120)) if (/^[a-z0-9_]{2,20}$/.test(k) && m.sflags[k]) o.sflags[k] = 1;          // trophées d'histoire (lot 6)
    if (m.cs && typeof m.cs === 'object') for (const k of Object.keys(m.cs).slice(0, 40)) { const s = m.cs[k]; if (!/^[a-z]{2,8}$/.test(k) || !s || typeof s !== 'object') continue; o.cs[k] = { races: int(s.races, 0, 1e6, 0), wins: int(s.wins, 0, 1e6, 0), podiums: int(s.podiums, 0, 1e6, 0), natWins: int(s.natWins, 0, 1e6, 0), roadWins: int(s.roadWins, 0, 1e6, 0), best: int(s.best, 1, 99, 99), titles: [0, 1, 2].map((i) => int(Array.isArray(s.titles) ? s.titles[i] : 0, 0, 999, 0)) }; }
    if (m.unlock && typeof m.unlock === 'object' && Array.isArray(m.unlock.cats)) for (const id of m.unlock.cats) if (typeof CATEGORIES !== 'undefined' && CATEGORIES.some((k) => k.id === id) && !o.unlock.cats.includes(id)) o.unlock.cats.push(id);
    if (m.cups && typeof m.cups === 'object') { o.cups = {}; for (const d of DISCIPLINES) { const c = m.cups[d.id]; if (c && typeof c === 'object') { const pts = {}; if (c.pts && typeof c.pts === 'object') for (const id of Object.keys(c.pts).slice(0, 40)) pts[int(+id, 0, 99, 0)] = int(c.pts[id], 0, 99999, 0); o.cups[d.id] = { r: int(c.r, 0, 5, 0), pts, best: int(c.best, 0, 3, 0) }; } } }
    if (m.daily && typeof m.daily === 'object') o.daily = { d: int(m.daily.d, 0, 99999999, 0), best: int(m.daily.best, 0, 3, 0), n: int(m.daily.n, 0, 9999, 0) };
    if (!Ach.paintOk(o, o.paint.c)) o.paint.c = 0; if (o.paint.bc >= 0 && !Ach.freeColOk(o, o.paint.bc)) o.paint.bc = -1; if (o.paint.ac >= 0 && !Ach.freeColOk(o, o.paint.ac)) o.paint.ac = -1;          // accent libre contrôlé comme la carrosserie (N-C22)
    if (typeof Progres !== 'undefined') Progres.san(m, o);          // niveau de joueur, étoiles, comptes par catégorie (13t-niveau.js)
    if (!Ach.classOk(o, o.klass)) o.klass = 0;          // jamais une classe non débloquée (était avalé par le commentaire ci-dessus)          // volet C : la couleur libre ne reproduit plus une peinture verrouillée      // jamais une peinture ou une classe non débloquée
    return o;
  }
  const sanOpt = (d) => {
    const o = optDefaults();
    if (d && typeof d === 'object' && d.fpsCap == null) o.fpsCap = 2;          // sauvegarde d'avant le défaut tactile : on ne change pas son réglage en silence
    if (d && typeof d === 'object') for (const k in OPT_MAX) o[k] = int(d[k], 0, OPT_MAX[k], o[k]);
    if (d && typeof d === 'object') { if (d.camv !== 1 && d.cam > 3) o.cam = 0; o.views = Array.isArray(d.views) ? d.views.slice(0, OPT_MAX.cam + 1).map((v) => { return Array.isArray(v) && v.some((x) => x) ? [0, 1, 2, 3, 4].map((k) => int(v[k], -5, 5, 0)) : null; }) : []; } o.camv = 1;          // TV et Hélico (anciens 4 et 5) ne sont plus des vues de conduite ; réglages de chaque vue
    if (d && typeof d === 'object' && d.brakeA == null) o.brakeA = o.assist;          // l'aide au freinage faisait partie de l'aide à la conduite
    if (o.tilt) { o.scheme = 4; o.tilt = o.tiltinv = 0; }          // l'ancien interrupteur « Inclinaison (expérimental) » est devenu un choix de « Direction tactile » ; son sens était inversé sur Android
    if (d && typeof d === 'object' && d.startV !== 1 && d.startLock == null) o.startLock = 1; o.startV = 1;          // un choix explicite antérieur n'est plus écrasé (N-C11)
    if (d && typeof d === 'object' && d.formV !== 1 && d.formation == null) o.formation = 1; o.formV = 1;          // idem (N-C11)          // tour de formation par défaut, une fois, pour toutes les sauvegardes (bouton Passer si on n'en veut pas)          // audit 8 : feux réalistes par défaut, une fois, pour toutes les sauvegardes (il faut attendre l'extinction des feux)
    if (d && typeof d === 'object' && d.pracV !== 1) o.practice = 0; o.pracV = 1;          // essais libres : sur demande seulement (la version du 1er janvier 2027 les avait remis à tout le monde)
    if (d && typeof d === 'object' && d.qv !== 4) {          // anciennes échelles → Auto, Ultra bas, Bas, Moyen, Haut, Très haut, Hyper, Hyper Max
      if (d.qv === 2) { const q = int(d.quality, 0, 5, 0); o.quality = q ? q + 1 : 0; const a = int(d.autoLv, 0, 5, 0); o.autoLv = a ? a + 1 : 0; }
      else if (d.qv !== 3) { o.quality = [0, 4, 3, 2][int(d.quality, 0, 3, 0)]; o.autoLv = 0; }
      /* échelle 3 → 4 (finitions) : « Très haut » s'insère avant Hyper ; Hyper (5) et Hyper Max (6) montent d'un cran */
      const up = (v) => (v >= 5 ? v + 1 : v);
      o.quality = up(o.quality); o.autoLv = up(o.autoLv); if (d.qv === 3) o.autoTop = up(o.autoTop);
      o.qv = 4;
    }
    if (d && typeof d === 'object' && d.hudv !== 2) { if (d.hudv !== 1) o.chrono = 0; o.relative = 0; o.carmap = Math.min(o.carmap, 1); o.hudv = 2; }          // écran de course refait, une information à la fois (docs/ECRAN.md) : plus de deuxième classement, le schéma des dégâts après un choc seulement ; une fois, pour toutes les sauvegardes
    if (d && typeof d === 'object' && d.vv !== 1) {          // volumes : 4 crans (0 à 3) → pourcentage (curseurs)
      for (const k of ['vol', 'veng', 'vfx', 'vmus', 'vvoice']) if (d[k] != null) o[k] = [0, 30, 60, 100][int(d[k], 0, 3, 3)];
      o.vv = 1;
    }
    if (d && typeof d === 'object' && d.cv !== 1) { if (o.cast === 1) o.cast = 2; o.cv = 1; }          // commentateurs : « Texte » était le réglage de départ ; ils ont maintenant une vraie voix
    return o;
  };
  function sanKeys(d) { const o = {}; if (d && typeof d === 'object') for (const a of KEY_ACTIONS) if (typeof d[a] === 'string' && /^[A-Za-z0-9]{1,20}$/.test(d[a])) o[a] = d[a]; return o; }
  function sanPad(d) {            // axes appris pour un volant de jeu
    const o = {}; if (!d || typeof d !== 'object') return o;
    const ax = (m, pedal) => (m && typeof m === 'object' ? (pedal ? { i: int(m.i, 0, 31, 0), rest: num(m.rest, -1, 1, 0), full: num(m.full, -1, 1, 1) } : { i: int(m.i, 0, 31, 0), inv: m.inv === true }) : null);
    const st = ax(d.steer, false), g = ax(d.gas, true), b = ax(d.brake, true); if (st) o.steer = st; if (g) o.gas = g; if (b) o.brake = b;
    if (d.btns && typeof d.btns === 'object') { const btns = {}; for (const k of ['padY', 'pause', 'mirror', 'gearUp', 'gearDown', 'boost']) if (Number.isInteger(d.btns[k]) && d.btns[k] >= 0 && d.btns[k] <= 31) btns[k] = d.btns[k]; if (Object.keys(btns).length) o.btns = btns; }          // B69 : boutons manette remappés
    return o;
  }
  function sanQCfg(d) {
    const o = QUICK_DEF(); if (!d || typeof d !== 'object') return o;
    if (typeof CATEGORIES !== 'undefined' && CATEGORIES.some((k) => k.id === d.cat)) o.cat = d.cat; if (typeof d.track === 'string' && TRACKS[d.track]) o.track = d.track;
    if (typeof d.trace === 'string' && Versions.TRA[d.trace]) o.trace = d.trace;
    if (typeof d.surf === 'string' && Object.keys(SOLS).includes(d.surf)) o.surf = d.surf;
    if (Versions.IDS.includes(d.ver) && d.ver) o.ver = d.ver;          // version du circuit (05se-versions.js), seulement si choisie
    o.laps = int(d.laps, 0, OPT_MAX.laps, 1); o.skill = int(d.skill, 0, 100, 50); o.start = int(d.start, 0, 40, 0); o.field = int(d.field, 0, 40, 0); o.weather = int(d.weather, 0, OPT_MAX.weather, 1); if (d.heure === 0 || d.heure === 2) o.heure = d.heure;          // l'heure avance : 0 jamais, 2 toujours ; absent : dans les longues courses
   
    o.sky = SKIES.includes(d.sky) ? d.sky : 'day'; o.dmg = int(d.dmg, 0, OPT_MAX.dmg, 1); o.phys = physNo(d.phys); o.rules = d.rules in RULESETS || d.rules === 'custom' ? d.rules : 'full';
    for (const k of QR) o[k] = int(d[k], 0, 1, 1);
    for (const k of QA) o[k] = int(d[k], -1, OPT_MAX[k], -1); if (d.brakeA == null && o.assist >= 0) o.brakeA = o.assist;          // B26 : idem en course rapide
    o.duoAi = int(d.duoAi, 0, 2, 1); o.ghost = int(d.ghost, 0, 2, 1); o.ttLaps = [3, 5, 10, 15, 25].includes(d.ttLaps) ? d.ttLaps : 5; o.duoN = int(d.duoN, 2, 4, 2); { const n = int(d.elN, 0, 30, 0); if (n) o.elN = n; } { const e = Epoques.keep(Epoques.catOf(d.era), d.era); if (e) o.era = e; }          // voitures en Élimination, seulement si choisi (les anciennes sauvegardes ne changent pas)
    if (int(d.drf, 0, 4, 0)) o.drf = d.drf;          // drift : le format, seulement s'il n'est pas « solo »
    if (d.fspd === 0 || d.fspd === 2) o.fspd = d.fspd; if (d.fgrav === 1) o.fgrav = 1; if (d.fmix === 0) o.fmix = 0; if (d.fjeu === 1) o.fjeu = 1;          // modes fun (Fun.conf) : vitesse, gravité réduite, même catégorie, ballons ; seulement si choisi
    o.wear = int(d.wear, 0, 3, 0);          // A25 : mode durées réelles (anciennes sauvegardes inchangées)
    o.mstop = int(d.mstop, 0, 1, 1); if (d.mstopV !== 1 && d.mstop == null) o.mstop = 1; o.mstopV = 1;          // un « non » explicite survit à la migration (N-C11)
    o.cu = int(d.cu, 0, 1, 0);          // arrêt obligatoire par défaut en course rapide, une fois (le menu peut le retirer)
    o.tyre = int(d.tyre, 0, 3, 0); o.stype = int(d.stype, 0, 2, 0); o.aggr = int(d.aggr, 0, 2, 0); o.same = int(d.same, 0, 1, 0); o.cgen = int(d.cgen, 0, 2, 0); o.tm = int(d.tm, 0, TEAMS.length, 0); o.seat = int(d.seat, 1, 2, 1);          // audit 8 (lot A2) : 1 = voitures identiques (sans concept d'écurie)          // gommes au départ, type de départ, combativité des adversaires
    return o;
  }
  function sanQuick(d) {
    const o = garage(); o.last = sanQCfg(null); o.favs = []; o.tt = {}; o.ttOld = {}; o.cv = 2; o.gh = []; o.cars = {}; o.rec = []; o.best = {}; o.wxV = 1;
    if (!d || typeof d !== 'object') return o;
    sanGarage(o, d); o.last = sanQCfg(d.last); if (d.wxV !== 1 && !o.last.weather) o.last.weather = 1;          // refonte 1.3 : la pluie peut arriver, une fois pour tous (le menu peut la retirer)
    if (Array.isArray(d.favs)) o.favs = d.favs.slice(0, 8).filter((f) => f && typeof f === 'object').map((f) => { const r = { name: str(f.name, 48, ''), cfg: sanQCfg(f.cfg) }; if (typeof f.tab === 'string' && QTABS.includes(f.tab)) r.tab = f.tab; return r; });
    /* ce que le jeu retient (QMem, 15i1-parcours.js ; cv : version de la conduite, les temps d'avant ne se comparent plus) : réglages par voiture (écarts aux réglages d'origine), trois dernières courses, tes places et temps par voiture et circuit */
    const isO = (x) => x && typeof x === 'object' && !Array.isArray(x), K = typeof CATEGORIES !== 'undefined' ? CATEGORIES : [];
    if (isO(d.cars)) for (const k of K) if (isO(d.cars[k.id])) { const c = sanQCfg(Object.assign(QUICK_DEF(), d.cars[k.id])), z = QUICK_DEF(), r = {}; for (const x in c) if (x !== 'cat' && c[x] !== z[x]) r[x] = c[x]; o.cars[k.id] = r; }
    if (Array.isArray(d.rec)) o.rec = d.rec.slice(0, 3).filter((x) => isO(x) && QTABS.includes(x.tab)).map((x) => ({ tab: x.tab, cfg: sanQCfg(x.cfg) }));
    if (isO(d.best)) for (const k of Object.keys(d.best).slice(0, 400)) { const b = d.best[k]; if (/^[a-z]{2,8}\d{0,3}:[a-z0-9_]{3,32}$/.test(k) && Array.isArray(b)) o.best[k] = [int(b[0], 0, 99999, 0), int(b[1], 0, 99999, 0), int(b[2], 0, 60, 0), d.cv === 2 ? num(b[3], 0, 900, 0) : 0]; }
    if (d.ttOld && typeof d.ttOld === 'object') for (const k of Object.keys(d.ttOld).slice(-TT_MAX)) { const r = d.ttOld[k]; if (/^[a-z]{2,8}\d{0,2}:[a-z0-9_]{3,32}$/.test(k) && r && typeof r === 'object') o.ttOld[k] = { t: num(r.t, 5, 900, 900) }; }
    if (d.tt && typeof d.tt === 'object') { const TK = Object.keys(d.tt).slice(-TT_MAX); for (const [i, k] of TK.entries()) { const r = d.tt[k]; if (!/^[a-z]{2,8}\d{0,2}:[a-z0-9_]{3,32}$/.test(k) || !r || typeof r !== 'object') continue; if (r.v !== 2) { o.ttOld[k] = { t: num(r.t, 5, 900, 900) }; continue; }          // record d'avant la grande refonte de la conduite : gardé pour mémoire, mais un nouveau compte à part (les vieux temps étaient imbattables)
      o.tt[k] = { v: 2, t: num(r.t, 5, 900, 900), g: i >= TK.length - TT_GHOST && Array.isArray(r.g) && r.g.length <= 6000 ? r.g.map((x) => int(x, -2e6, 2e6, 0)) : [] }; } }
    if (d.mem && typeof d.mem === 'object') { const m = {}; for (let id = 1; id < 64; id++) { const v = num(d.mem[id], 0, 10, 0); if (v > 0) m[id] = v; } if (Object.keys(m).length) o.mem = m; }          // rancunes de course rapide (Humeur, 10-ai.js)
    if (typeof ghSan === 'function') o.gh = ghSan(d.gh);          // fantômes reçus par code (15w-modes3.js)
    return o;
  }
  function sanRules(d) {           // règles d'une carrière : préréglage Réalistes (full) / Simplifiées (simple) / Sur mesure (custom), plus les dégâts
    const o = { rules: 'full', qualy: 1, stages: 1, pitmode: 1, pitgame: 1, yellow: 1, pen: 1, fail: 1, dmg: 1 }; if (!d || typeof d !== 'object') return o;
    o.rules = d.rules in RULESETS || d.rules === 'custom' ? d.rules : 'full'; for (const k of QR) o[k] = int(d[k], 0, 1, 1); o.dmg = int(d.dmg, 0, 2, 1); return o;
  }
  const ceff = (c, k) => { const r = c.rules || sanRules(null); return r.rules !== 'custom' && RULESETS[r.rules] && k in RULESETS[r.rules] ? RULESETS[r.rules][k] : r[k]; };
  /* une carrière voit les réglages communs, sauf ses propres options de course (niveau, règles, dégâts, conduite, aides choisies pour la course) */
  function careerOpt(c) {
    return new Proxy({}, {
      get(_, k) {
        if (k === 'skill') return c.skill; if (k === 'phys') return c.phys; if (k === 'dmg') return c.rules ? c.rules.dmg : 1;
        if (QR.includes(k)) return k in over ? over[k] : ceff(c, k);
        if (QA.includes(k) && c.aids && c.aids[k] >= 0) return c.aids[k];          // B26 : chaque aide a sa ligne
        return box.opt[k];
      },
      set(_, k, v) { if (k === 'skill') c.skill = v; else if (k === 'phys') c.phys = v; else if (k === 'dmg') c.rules.dmg = v; else if (QR.includes(k)) over[k] = v; else box.opt[k] = v; return true; },
      has(_, k) { return k in box.opt; }, ownKeys() { return Reflect.ownKeys(box.opt); },
      getOwnPropertyDescriptor(_, k) { return k in box.opt ? { value: this.get(_, k), enumerable: true, configurable: true, writable: true } : undefined; }
    });
  }
  /* choix du joueur dans RÉGLAGES (Game.setOpt). Les vues careerOpt / qopt servent aussi aux modes qui forcent une règle le temps
     d'une session (over) ; un choix du joueur, lui, doit rester : écrit là où le mode en cours le relit, et gardé.
     - aides (QA) : réglage commun ; la carrière ou la course rapide en cours suit à nouveau RÉGLAGES (avant : une aide propre
       au mode, ou imposée par une ancienne difficulté d'histoire, l'emportait et le choix restait sans effet) ;
     - règles (QR) : règles de la carrière ou de la course rapide, passées en « Sur mesure » (avant : oubliées à la session suivante).
     c : la carrière en cours, ou null (accueil, course rapide et autres modes). Rend false si la clé n'est pas concernée. */
  function setUser(c, k, v) {
    if (QA.includes(k)) { box.opt[k] = v; if (c) { if (c.aids) c.aids[k] = -1; } else box.quick.last[k] = -1; return true; }
    if (QR.includes(k)) {
      const r = c ? (c.rules || (c.rules = sanRules(null))) : box.quick.last, P = RULESETS[r.rules];
      if (r.rules !== 'custom') { if (P) for (const x of QR) if (x in P) r[x] = P[x]; r.rules = 'custom'; }
      r[k] = v; delete over[k]; return true;
    }
    return false;
  }
  const qeff = (k) => { const q = box.quick.last; if (k in over) return over[k]; return q.rules !== 'custom' && RULESETS[q.rules] && k in RULESETS[q.rules] ? RULESETS[q.rules][k] : q[k]; };
  /* les options vues pendant une course rapide : réglages communs, sauf les options de course prises dans sa configuration */
  const qopt = new Proxy({}, {
    get(_, k) {
      const q = box.quick.last;
      if (k === 'disc') { const c = typeof CAT !== 'undefined' ? CAT[q.cat] : null, i = DISCIPLINES.findIndex((x) => x.id === (c && c.disc)); return i >= 0 ? i : 0; }
      if (k === 'track') { const i = TRACK_ORDER.indexOf(q.track); return i >= 0 ? i : 1; }
      if (QK.includes(k)) return qeff(k);
      if (QA.includes(k) && q[k] >= 0) return q[k];
      return box.opt[k];
    },
    set(_, k, v) {
      const q = box.quick.last;
      if (k === 'disc') { const D = DISCIPLINES[v], c = typeof CATEGORIES !== 'undefined' ? CATEGORIES.find((x) => x.disc === (D && D.id)) : null; if (c) q.cat = c.id; return true; }
      if (k === 'track') { if (TRACK_ORDER[v]) q.track = TRACK_ORDER[v]; return true; }
      if (QR.includes(k)) { over[k] = v; return true; }                           // règle forcée par un mode (leçon des stands…) : le temps de la session
      if (QK.includes(k)) { q[k] = v; return true; }
      box.opt[k] = v; return true;
    },
    has(_, k) { return k in box.opt; },
    ownKeys() { return Reflect.ownKeys(box.opt); },
    getOwnPropertyDescriptor(_, k) { return k in box.opt ? { value: this.get(_, k), enumerable: true, configurable: true, writable: true } : undefined; }
  });
  const emptyBox = () => ({ v: SAVE_V, opt: optDefaults(), keys: {}, pad: {}, meta: metaDefaults(), quick: sanQuick(null), careers: [], cur: '', stories: [], garage: sanGarage4(null), hall: [] });
  const known = (d) => !!(d && typeof d === 'object' && (Number.isInteger(d.v) && d.v >= 3 && d.v <= SAVE_V));          // v3 à v6 : converties à la lecture
  function sanBox(d) {
    const b = emptyBox(); if (!known(d)) return b;
    b.opt = sanOpt(d.opt); b.keys = sanKeys(d.keys); b.pad = sanPad(d.pad); b.meta = sanMeta(d.meta); b.quick = sanQuick(d.quick);
    const seen = {};
    if (Array.isArray(d.careers) && d.careers.length > MAX_CAREERS) truncated = d.careers.length - MAX_CAREERS;
    if (Array.isArray(d.careers)) for (const c of d.careers.slice(0, MAX_CAREERS)) { const o = sanCareer(c); if (!o.started) continue; if (!o.id || seen[o.id]) o.id = newId(); seen[o.id] = 1; b.careers.push(o); }
    b.cur = b.careers.some((c) => c.id === d.cur) ? d.cur : '';
    b.stories = typeof histSan === 'function' ? histSan(d.stories) : [];          // emplacements d'histoire (lot 6, 15zq-histoire.js)
    if (typeof Palmares !== 'undefined') b.hall = Palmares.san(d.hall);          // v7 : palmarès des carrières arrêtées
    b.garage = sanGarage4(d.garage);                                              // refonte R0 : garage (v4)
    if ((d.v | 0) < 5 && typeof Pilote !== 'undefined') for (const o of b.careers) b.garage.credits += Pilote.migrate(o);          // refonte R5 : carrières de pilote ; l'argent devient réputation et crédits cosmétiques
    /* refonte R6 : plus de mode Histoire à part. Chaque histoire devient une carrière de pilote (sa saison en cours, ou une carrière
       neuve dans la catégorie de l'étape suivante) qui garde le récit : relations, drapeaux des choix, scènes vues, licence, réputation */
    if ((d.v | 0) < 6 && typeof Recit !== 'undefined') {
      for (const st of b.stories) {
        const r = Recit.fromStory(st, b.careers); if (!r) continue; const c = r.c;
        if (r.made) { c.id = newId() + b.careers.length; c.created = c.played = st.played || Date.now(); b.careers.unshift(c); c.rc.cid = c.id; }
        if (typeof Pilote !== 'undefined') { if (!c.dc || !c.dc.goal) { delete c.dc; Pilote.init(c); } b.garage.credits += Pilote.migrate(c); }
        if (c.dc && c.dc.legacy) c.dc.legacy.story = st.id;          // l'histoire d'où vient la carrière
        c.rc = Recit.san(c.rc, c.id);
        if (!b.cur || b.cur === c.id) b.cur = c.id;
      }
      if (b.careers.length > MAX_CAREERS) b.careers.length = MAX_CAREERS;
      b.careers = b.careers.map((c) => Object.assign(sanCareer(c), { id: c.id }));          // ordre des champs stable : un export puis un import redonnent la même sauvegarde
    }
    for (const c of b.careers) { delete c.storySlot; delete c.storyKey; }
    b.stories = [];          // R6 : plus d'emplacements d'histoire
    /* histoires commencées avant que la difficulté cesse d'imposer les aides : Découverte gardait l'aide « Forte », Exigeant ni aide
       ni conseils, et RÉGLAGES restait sans effet. Ces carrières suivent de nouveau RÉGLAGES (une seule fois : aidsV). */
    for (const c of b.careers) {
      if (c.aidsV) continue; c.aidsV = 1;
      const story = !!(c.dc && c.dc.legacy && c.dc.legacy.story) || !!(c.rc && typeof c.rc.id === 'string' && !/^hr/.test(c.rc.id));          // venue d'une histoire (Recit.init nomme ses récits « hr… »)
      const df = story && c.rc ? c.rc.diff : -1;
      if (df === 0 && c.aids.assist === 2) c.aids.assist = -1;
      if (df === 2) { if (c.aids.assist === 0) c.aids.assist = -1; if (c.aids.hint === 0) c.aids.hint = -1; }
    }
    if ((d.v | 0) < 7 && typeof Progres !== 'undefined') {          // v7 : ce qui a déjà été joué donne un niveau, des étoiles et des trophées de catégorie ; et la fin des carrières d'aujourd'hui est annoncée dans leur boîte
      Progres.migrate(b.meta, b.quick);
      for (const c of b.careers) if (c.inbox) Career2.mail(c, 'OVALIA', 'Une nouvelle carrière se prépare', 'Elle arrivera dans une prochaine grande mise à jour. Ce jour-là, cette carrière s\'arrêtera : profites-en ! Ton palmarès, tes trophées, tes records et tes livrées resteront.');
    }
    return b;
  }
  const newId = () => 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
  /* lecture au lancement (audit 6) : une sauvegarde valide est d'abord copiée en secours ; une sauvegarde abîmée ou d'une ancienne version
     n'est plus effacée en silence : elle est gardée à part, la copie de secours est rechargée si elle existe, et un message le dit (note) */
  let note = '';
  const BAK = KEY + '.secours', BROKEN = KEY + '.abimee', OLD = KEY + '.ancienne', SUM = KEY + '.sum';
  /* somme de contrôle (FNV-1a) de la sauvegarde locale et des exports : détecte une copie tronquée ou abîmée
     avant de l'adopter. Les anciennes sauvegardes sans somme restent acceptées (compatibilité). */
  const checksum = (t) => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); };
  function readBox() {
    const LS = window.localStorage, raw = LS.getItem(KEY); note = '';
    if (raw == null) return emptyBox();
    let d; try { d = JSON.parse(raw); } catch (e) { d = undefined; if (window.OVALIA_JOURNAL) OVALIA_JOURNAL.add('sauvegarde illisible : ' + e.message, '12-save.js'); }          /* D20 */
    /* somme présente mais fausse : le fichier est abîmé même s'il se lit ; on repart de la copie de secours si elle est saine */
    if (known(d)) { const sum = LS.getItem(SUM); if (sum && sum !== checksum(raw)) { let b = null; try { const r2 = LS.getItem(BAK), d2 = r2 && JSON.parse(r2); if (known(d2)) b = sanBox(d2); } catch (e) { b = null; } if (b) { try { LS.setItem(BROKEN, raw); } catch (e) { /* stockage plein */ } note = 'brokenBak'; return b; } } }
    if (known(d)) {
      if (d.v < SAVE_V) { const K = KEY + '.v' + d.v; try { if (LS.getItem(K) == null) LS.setItem(K, raw); } catch (e) { /* stockage plein */ } }          // copie brute de l'ancienne version (v3 : R0, v4 : R5), jamais écrasée          // refonte R0 : copie brute de la v3, jamais écrasée
      try { LS.setItem(BAK, raw); } catch (e) { /* stockage plein : pas de copie */ }
      if ((d.opt && d.opt.formV !== 1 && d.opt.formation == null) || (d.quick && d.quick.last && d.quick.last.mstopV !== 1 && d.quick.last.mstop == null)) note = 'mig';          // N-B8 : tour de formation / arrêt obligatoire activés par migration, on le dit une fois
      return sanBox(d);
    }
    const old = !!(d && typeof d === 'object' && (d.v === 1 || d.v === 2));
    try { LS.setItem(old ? OLD : BROKEN, raw); } catch (e) { /* stockage plein */ }
    let b = null; try { const r2 = LS.getItem(BAK), d2 = r2 && JSON.parse(r2); if (known(d2)) b = sanBox(d2); } catch (e) { b = null; }
    note = (old ? 'old' : 'broken') + (b ? 'Bak' : '');
    return b || emptyBox();
  }
  const current = () => box.careers.find((c) => c.id === box.cur) || draft || (draft = careerDefaults());
  /* la « racine » vue par le jeu : la mémoire de course rapide (argent, garage), plus meta, career et opt communs */
  function root() {
    const r = box.quick;
    Object.defineProperty(r, 'opt', { get: () => qopt, enumerable: false, configurable: true });
    Object.defineProperty(r, 'meta', { get: () => box.meta, set: (v) => { box.meta = v; }, enumerable: false, configurable: true });
    Object.defineProperty(r, 'career', { get: current, set: adopt, enumerable: false, configurable: true });
    return r;
  }
  /* une carrière qui vient de commencer entre dans la liste */
  function adopt(c) {
    if (!c || typeof c !== 'object') return;
    const i = box.careers.findIndex((x) => x.id && x.id === c.id);
    if (i >= 0) { box.careers[i] = c; box.cur = c.id; draft = null; return; }
    if (!c.started) { draft = c; box.cur = ''; return; }
    c.id = newId(); c.created = c.played = Date.now(); box.careers.unshift(c); if (box.careers.length > MAX_CAREERS) { truncated += box.careers.length - MAX_CAREERS; box.careers.length = MAX_CAREERS; } box.cur = c.id; draft = null;
  }
  let bakAt = 0;
  /* plus de place : les copies des très anciennes versions s'en vont d'abord, une par une ; la partie passe avant */
  function put(LS, raw) {
    for (const v of [3, 4, 5, 6, 0]) { try { LS.setItem(KEY, raw); return; } catch (e) { const k = KEY + '.v' + v; if (!v) throw e; LS.removeItem(k); } }
  }
  function write() {
    try {
      const LS = window.localStorage, raw = JSON.stringify(box), prev = LS.getItem(KEY);
      /* copie de secours tournante pendant la session (au plus toutes les 10 s, et seulement si l'ancienne
         version est lisible) : une corruption en cours de partie ne coûte plus toute la session */
      if (prev && prev !== raw && Date.now() - bakAt > 10000) { try { if (known(JSON.parse(prev))) { LS.setItem(BAK, prev); bakAt = Date.now(); } } catch (e) { /* ancienne copie illisible : on garde le secours actuel */ } }
      put(LS, raw); try { LS.setItem(SUM, checksum(raw)); } catch (e) { /* la sauvegarde passe avant sa somme */ }
      ok = true;
    } catch (e) { ok = false; }
    return ok;
  }
  function load() {
    try { box = readBox(); ok = true; } catch (e) { box = emptyBox(); ok = false; }      // stockage bloqué (mode privé...) ou JSON illisible
    draft = null; return root();
  }
  function save(r) { const c = r && r.career; if (c && c.started && !c.id) adopt(c); if (c && c.id) c.played = Date.now(); return write(); }
  /* ---------- liste des carrières ---------- */
  const careers = () => box.careers.slice().sort((a, b) => b.played - a.played);
  function selectCareer(id) { const c = box.careers.find((x) => x.id === id); if (!c) return null; box.cur = id; draft = null; c.played = Date.now(); write(); return c; }
  function newDraft(cat) { box.cur = ''; draft = careerDefaults(); draft.cat = cat || 'stock'; return draft; }
  /* le palmarès d'une carrière qui s'arrête reste dans la salle des trophées (13u-palmares.js) */
  function archive(c, why) { if (!Palmares.worth(c)) return; const p = Palmares.of(c, why); if (p) box.hall = [p].concat(box.hall.filter((x) => x.id !== p.id)).slice(0, Palmares.MAX); }
  function forgetHall(id) { const n = box.hall.length; box.hall = box.hall.filter((x) => x.id !== id); return n !== box.hall.length && write(); }
  /* phase 3, quand la nouvelle carrière sera là : les carrières d'avant s'arrêtent, leur palmarès reste. Rien ne l'appelle encore */
  function retireOld() { const L = box.careers.filter(Route.old); for (const c of L) { archive(c, 'new'); box.careers.splice(box.careers.indexOf(c), 1); if (box.cur === c.id) { box.cur = ''; draft = null; } } if (L.length) write(); return L.length; }
  function deleteCareer(id) { const i = box.careers.findIndex((x) => x.id === id); if (i < 0) return false; archive(box.careers[i]); box.careers.splice(i, 1); if (box.cur === id) { box.cur = ''; draft = null; } write(); return true; }
  /* B16 : annuler une suppression (la copie vient de la liste, elle est déjà bornée par sanCareer) */
  function restoreCareer(c) { if (!c || typeof c !== 'object' || !/^[a-z0-9]{4,24}$/.test(c.id || '') || box.careers.length >= MAX_CAREERS || box.careers.some((x) => x.id === c.id)) return false; box.careers.unshift(JSON.parse(JSON.stringify(c))); box.hall = box.hall.filter((x) => x.id !== c.id); write(); return true; }
  /* « tout effacer » local : toutes les clés du jeu (partie, secours, anciennes versions, jeton de session,
     invité, bienvenue, file d'envoi, défi, bloqués, signalements…), pas seulement la partie. Le compte et la
     sauvegarde EN LIGNE ne sont pas touchés ici : c'est Mon compte → Supprimer mon compte. */
  function wipe() {
    try {
      const LS = window.localStorage, ks = [];
      for (let i = 0; i < LS.length; i++) { const k = LS.key(i); if (k && (k === KEY || k.startsWith(KEY + '.') || k.startsWith('ovalia.'))) ks.push(k); }
      for (const k of ks) LS.removeItem(k);
      ok = true;
    } catch (e) { ok = false; }
    box = emptyBox(); draft = null; return root();
  }
  /* catégories débloquées (communes à toutes les carrières) */
  const unlocked = (id) => box.meta.unlock.cats.includes(id);
  function unlockCat(id) { if (unlocked(id)) return false; box.meta.unlock.cats.push(id); write(); return true; }
  /* export : tout le jeu dans un texte JSON ; import : valide tout (seul le format OVALIA 2 est accepté) */
  /* l'export contient la partie (carrières, réglages, trophées, circuits créés…) ; ni le compte en ligne,
     ni l'invité, ni les replays (IndexedDB) : l'écran le dit. La somme permet de repérer une copie abîmée. */
  function exportText() { const data = JSON.stringify(box); return JSON.stringify({ game: CFG.brand.name, app: 'OVALIA', saveV: SAVE_V, exported: new Date().toISOString(), sum: checksum(data), data: box }); }
  /* copie gardée avant le dernier import/remplacement : restaurable depuis Réglages → Partie.
     Restaurer échange les deux parties (l'actuelle devient la copie), donc rien n'est perdu dans l'opération. */
  const AVANT = KEY + '.avant-import';
  const avantImportInfo = () => { try { const raw = window.localStorage.getItem(AVANT); if (!raw) return null; const info = importInfo(raw); return info.ok ? info : null; } catch (e) { return null; } };
  function restoreAvantImport() {
    try {
      const LS = window.localStorage, raw = LS.getItem(AVANT); if (!raw) return { ok: false, error: 'none' };
      const info = importInfo(raw); if (!info.ok) return info;
      const cur = LS.getItem(KEY), prevBox = box;
      box = sanBox(JSON.parse(raw)); draft = null;
      if (!write()) { box = prevBox; draft = null; try { if (cur != null) { LS.setItem(KEY, cur); LS.setItem(SUM, checksum(cur)); } } catch (e) {} return { ok: false, error: 'write' }; }
      try { if (cur) LS.setItem(AVANT, cur); else LS.removeItem(AVANT); } catch (e) { /* la restauration a réussi, l'échange de copie est un bonus */ }
      return { ok: true, careers: info.careers };
    } catch (e) { return { ok: false, error: 'json' }; }
  }
  /* résumé d'une sauvegarde à importer, sans rien appliquer : l'écran demande confirmation avec ces chiffres */
  function importInfo(text) {
    try {
      if (typeof text !== 'string' || text.length > 4e6) return { ok: false, error: 'size' };
      let d = JSON.parse(text); const sum = d && d.sum;
      if (d && d.data && typeof d.data === 'object') { if (sum && sum !== checksum(JSON.stringify(d.data))) return { ok: false, error: 'sum' }; d = d.data; }
      if (!known(d)) return { ok: false, error: d && (d.v === 1 || d.v === 2) ? 'old' : 'format' };
      const careers = Array.isArray(d.careers) ? d.careers.length : 0;
      return { ok: true, careers, over: Math.max(0, careers - MAX_CAREERS), saveV: d.v | 0,
        trophies: d.meta && d.meta.ach && typeof d.meta.ach === 'object' ? Object.keys(d.meta.ach).length : 0,
        tracks: d.meta && Array.isArray(d.meta.circ) ? d.meta.circ.length : 0 };
    } catch (e) { return { ok: false, error: 'json' }; }
  }
  /* B18 : ce que contient une sauvegarde importée, sans rien appliquer (confirmation avant écrasement) */
  function peekImport(text) {
    try {
      if (typeof text !== 'string' || text.length > 4e6) return { ok: false, error: 'size' };
      let d = JSON.parse(text); const exported = d && typeof d.exported === 'string' ? d.exported.slice(0, 10) : '';
      if (d && d.data && typeof d.data === 'object') d = d.data;
      if (!known(d)) return { ok: false, error: d && (d.v === 1 || d.v === 2) ? 'old' : 'format' };
      const careers = Array.isArray(d.careers) ? d.careers.length : 0;
      const races = d.meta && d.meta.cnt && isFinite(d.meta.cnt.races) ? Math.round(d.meta.cnt.races) : 0;
      const names = (Array.isArray(d.careers) ? d.careers : []).slice(0, 3).map((c) => c && c.driver && typeof c.driver.name === 'string' ? c.driver.name.slice(0, 20) : '').filter(Boolean);
      return { ok: true, careers, races, names, exported };
    } catch (e) { return { ok: false, error: 'json' }; }
  }
  function importText(text) {
    const info = importInfo(text); if (!info.ok) return info;
    try {
      let d = JSON.parse(text); if (d && d.data && typeof d.data === 'object') d = d.data;
      const LS = window.localStorage, prevRaw = LS.getItem(KEY), prevBox = box;
      try { if (prevRaw) LS.setItem(KEY + '.avant-import', prevRaw); } catch (e) { /* pas de place pour la copie : l'import reste possible, l'écran l'a annoncé */ }
      box = sanBox(d); draft = null;
      if (!write()) {          // écriture refusée (quota…) : on ne prétend pas que c'est importé, on remet l'ancienne partie
        box = prevBox; draft = null;
        try { if (prevRaw != null) { LS.setItem(KEY, prevRaw); LS.setItem(SUM, checksum(prevRaw)); } } catch (e) { /* stockage toujours bloqué */ }
        return { ok: false, error: 'write' };
      }
      return { ok: true, careers: info.careers, over: info.over };
    } catch (e) { return { ok: false, error: 'json' }; }
  }
  /* règles de course (RÉGLAGES › Course) lues par la course en cours : les choix du joueur, sauf en ligne et dans les épreuves à classement,
     où tout le monde a les mêmes règles ; seule la façon d'ouvrir l'aileron (à la touche ou automatique) reste la sienne */
  const DEF = optDefaults(), COMMON = Object.freeze(Object.assign({}, DEF, { drs: 2 })), COMMON_AUTO = Object.freeze(Object.assign({}, DEF, { drs: 1 }));
  const raceOpt = (G) => (G && (G.netRun || G.special) ? (box.opt.drs === 1 ? COMMON_AUTO : COMMON) : (G && G.profile && G.profile.opt) || box.opt);
  /* compatibilité des tests : une « racine » complète (garage + meta + carrière) bornée */
  function sanitize(d) { const o = sanQuick(d); o.meta = sanMeta(d && d.meta); o.career = sanCareer(d && d.career); return o; }
  return { SAVE_V, get garage() { return box.garage; }, load, save, wipe, sanRules, ceff, careerOpt, sanQCfg, QUICK_DEF, RULESETS, SKIES, qeff, clearOver: (k) => { if (k) delete over[k]; else over = {}; }, setUser, get quick() { return box.quick; }, careers, selectCareer, newDraft, deleteCareer, restoreCareer, forgetHall, retireOld, get hall() { return box.hall; }, unlocked, unlockCat, exportText, importText, importInfo, peekImport, avantImportInfo, restoreAvantImport, get truncated() { return truncated; }, clearTruncated: () => { truncated = 0; }, checksum, sanitize, sanOpt, careerDefaults, raceOpt, OPT_MAX, KEY_ACTIONS, MAX_CAREERS,
    get ok() { return ok; }, get note() { return note; }, get stories() { return box.stories || (box.stories = []); }, get opt() { return box.opt; }, get keys() { return box.keys; }, get pad() { return box.pad; }, get cur() { return box.cur; }, get count() { return box && box.careers ? box.careers.length : 0; }, writeBox: write };
})();

/* C26 (v3) : les réglages avec lesquels une médaille a été gagnée, gardés à côté d'elle et affichés.
   Code compact a/b/e/t/g/f/s/c = direction, freinage, ESP, antipatinage, gaz auto, flashbacks,
   niveau des adversaires, rattrapage. Une médaille d'avant n'a pas de code : « réglages inconnus ». */
const MedalCfg = (() => {
  const snap = () => { const o = Save.opt || {}, q = (Save.quick && Save.quick.last) || {};
    return ['a' + (o.assist | 0), 'b' + (o.brakeA | 0), 'e' + (o.esp | 0), 't' + (o.tc | 0), 'g' + (o.autogas | 0), 'f' + (o.flash | 0), 's' + clamp(q.skill == null ? (o.skill | 0) : q.skill | 0, 0, 100), 'c' + (q.cu ? 1 : 0)].join(' '); };
  const note = (meta, key, medal) => { if (!meta || !key || !(medal > 0)) return; meta.medalCfg = meta.medalCfg || {}; meta.medalCfg[key] = snap(); };
  function text(meta, key) {
    const code = meta && meta.medalCfg && meta.medalCfg[key]; if (!code) return T('réglages inconnus (médaille d\'avant)');
    const v = {}; for (const w of code.split(' ')) v[w[0]] = +w.slice(1);
    const lvl = (n) => T(['sans', 'légère', 'forte'][clamp(n | 0, 0, 2)]);
    return T('aides direction {a}, freinage {b}, ESP {e}, antipatinage {t} · gaz auto {g} · flashbacks {f} · adversaires {s} · rattrapage {c}',
      { a: lvl(v.a), b: lvl(v.b), e: lvl(v.e), t: lvl(v.t), g: T(v.g ? 'oui' : 'non'), f: T(['aucun', '1', '3', '5', '10', 'illimités'][clamp(v.f | 0, 0, 5)]), s: v.s | 0, c: T(v.c ? 'oui' : 'non') });
  }
  return { snap, note, text };
})();

const BRANDS = Marques.names('oval');          // contrats de course : les marques du jeu (04a-marques.js)
/* contrats : tier 0 facile, 1 moyen, 2 difficile ; kind 'live' (validé en course) ou 'end' (vérifié à l'arrivée) */
const OBJ = {
  finish: { tier: 0, kind: 'end', make: () => ({ target: 1, reward: 550, text: ['Terminer la course'] }) },
  clean: { tier: 0, kind: 'end', make: () => ({ target: 25, reward: 950, text: ['Finir avec moins de 25 % de dégâts'] }) },
  draft: { tier: 0, kind: 'live', make: () => ({ target: 25, reward: 900, text: ['Rouler 25 s dans le sillage d\'une voiture'] }) },
  speed: { tier: 0, kind: 'live', make: (r, x) => ({ target: x.speed, reward: 800, text: ['Atteindre {n} km/h', { n: Math.round(x.speed * 3.6) }] }) },
  pass: { tier: 1, kind: 'live', make: (r) => { const n = clamp(5 + r, 6, 16); return { target: n, reward: 750 + n * 40, text: ['Doubler {n} voitures', { n }] }; } },
  top: { tier: 1, kind: 'end', make: (r) => { const n = clamp(11 - r, 4, 10); return { target: n, reward: 1100 + (10 - n) * 150, text: ['Finir dans les {n} premiers', { n }] }; } },
  nostop: { tier: 1, kind: 'end', make: () => ({ target: 0, reward: 850, text: ['Finir sans passer aux stands'] }) },
  lap: { tier: 1, kind: 'live', make: (r, x) => { const t = Math.max(0.946 * x.lap, x.lap * (0.9915 - 0.0056 * (r - 1))); return { target: t, reward: 1350, text: ['Réussir un tour en moins de {t} s', { t: pct1(t) }] }; } },
  podium: { tier: 2, kind: 'end', make: () => ({ target: 3, reward: 2700, text: ['Terminer sur le podium'] }) },
  win: { tier: 2, kind: 'end', make: () => ({ target: 1, reward: 3600, text: ['Gagner la course'] }) },          // drift à deux et petits plateaux (« podium » y serait donné)
  led: { tier: 2, kind: 'live', make: () => ({ target: 1, reward: 2400, text: ['Passer la ligne en tête'] }) }
};
function pickSponsors(raceNo, rng, ctx) {   // un contrat facile, un moyen, un difficile ; marques distinctes
  /* les contrats suivent le sport (05z-sports.js) : pas de « meilleur tour » en derby ni de « sans arrêt » là où personne ne s'arrête ; un petit
     plateau (6 voitures en rallycross) demande des places en rapport : « dans les 10 premiers » y était donné */
  const tiers = [[], [], []], X = ctx && ctx.disc ? Sport.of(ctx.disc).obj : [], F = ctx && ctx.field || 22, small = F <= 8;
  for (const id in OBJ) if (!X.includes(id) && !(id === 'nostop' && ctx && (ctx.mstop || ctx.twoComp)) && (id === 'win' ? small : !(small && id === 'podium'))) tiers[OBJ[id].tier].push(id);
  if (!tiers[1].length) tiers[1].push('win');          // drift : un seul adversaire
  if (tiers[1][0] === 'win') tiers[2].length = 0;
  const brands = BRANDS.slice(); for (let i = brands.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = brands[i]; brands[i] = brands[j]; brands[j] = t; }
  return tiers.map((ids, tier) => {
    if (!ids.length) return null;
    const id = ids[Math.floor(rng() * ids.length)], o = OBJ[id].make(raceNo, ctx || { lap: 35.5, speed: 76.4 });
    if (id === 'top' && small) { o.target = Math.max(2, Math.ceil(F / 2)); o.text = ['Finir dans les {n} premiers', { n: o.target }]; }
    if (id === 'pass' && o.target > F - 4) { o.target = small ? Math.min(o.target, F - 2) : F - 4; o.text = ['Doubler {n} voitures', { n: o.target }]; }
    const brandFr = brands.pop(), r = { id, tier, kind: OBJ[id].kind, target: o.target, reward: o.reward, prog: 0, done: false };
    Object.defineProperty(r, 'text', { get: () => T(o.text[0], o.text[1]), enumerable: false });      // le texte et la marque suivent la langue choisie
    Object.defineProperty(r, 'brand', { get: () => T(brandFr), enumerable: false });
    return r;
  }).filter(Boolean);
}


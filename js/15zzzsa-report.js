'use strict';
/* =====================================================================
   15zzzsa. SIGNALER UN BUG / UNE PÉNALITÉ INJUSTE (demande du 1er janvier 2027)
   Touche F9 par défaut (remappable : Réglages, Commandes, clavier et manette ;
   bouton ⚑ tactile en course). À l'ouverture, l'instant est gelé : pause en solo
   et en écran partagé (pause commune), course qui continue avec l'IA au volant
   en ligne (comme la pause du salon). Capture de l'écran de jeu (canvas 3D
   redessiné juste avant la lecture, puis le HUD essentiel dessiné par-dessus :
   position, tour, vitesse, pénalités), contexte automatique complet.
   Le rapport est d'abord gardé sur l'appareil (localStorage, plafond et purge).
   L'envoi Supabase (table ovalia_bug_reports + bucket privé ovalia-reports,
   docs/supabase/ovalia-7-reports.sql) ne part que sur le bouton « Envoyer »,
   compte connecté seulement, jamais tout seul. Sans le SQL appliqué, l'envoi
   échoue en le disant et le rapport reste local, renvoyable plus tard.
   Pénalité injuste : retrait immédiat avec explication obligatoire, report lié
   créé en même temps, jamais silencieux (bannière, journal des pénalités,
   course marquée « report pénalité », temps non classé, hôte seul arbitre en
   ligne et salon informé quand le texte libre y est permis).
   Aucun innerHTML ici : tout est construit en DOM et textContent.
   ===================================================================== */
const Report = (() => {
  const KEY = 'ovalia.bugreports.v1', MAXN = 12, MAXCH = 3500000, MAXIMG = 550000;
  let open = false, root = null, els = {}, snap = null, wasPaused = false, netAI = false, lastFocus = null;
  const inputs = [];                       /* dernières touches et entrées, pour le contexte */
  const $id = (i) => document.getElementById(i);
  const G = () => (typeof Game !== 'undefined' ? Game : null);
  const num = (v, d) => (isFinite(v) ? Math.round(v * (d || 1)) / (d || 1) : null);
  const esc = (s) => String(s == null ? '' : s);

  function el(tag, cls, txt) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function btn(txt, cls, fn) {
    const b = el('button', 'repbtn' + (cls ? ' ' + cls : ''), txt);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }

  /* ---------- stockage local : plafond en nombre et en taille, purge des plus vieux (envoyés d'abord) ---------- */
  function load() {
    try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; }
  }
  function store(list) {
    let l = list.slice(-MAXN);
    const size = () => JSON.stringify(l).length;
    while (l.length > 1 && size() > MAXCH) {
      const i = l.findIndex((r) => r.sendState === 'sent');
      l.splice(i >= 0 ? i : 0, 1);
    }
    try { localStorage.setItem(KEY, JSON.stringify(l)); return true; } catch (e) {
      /* stockage plein : on retire les captures des plus vieux, puis les plus vieux rapports */
      for (const r of l) { if (size() <= MAXCH) break; if (r.img) r.img = ''; }
      while (l.length > 1) {
        try { localStorage.setItem(KEY, JSON.stringify(l)); return true; } catch (e2) { l.shift(); }
      }
      try { localStorage.setItem(KEY, JSON.stringify(l)); return true; } catch (e3) { return false; }
    }
  }
  function saveRec(rec) {
    const l = load(), i = l.findIndex((r) => r.id === rec.id);
    if (i >= 0) l[i] = rec; else l.push(rec);
    return store(l);
  }

  /* ---------- joueurs concernés (solo, écran partagé 2 à 4, en ligne : soi) ---------- */
  function players() {
    const g = G(); if (!g || !g.player) return [];
    const a = [{ car: g.player, n: 1 }];
    if (typeof Duo !== 'undefined' && Duo.on) Duo.players().forEach((c, i) => a.push({ car: c, n: i + 2 }));
    return a;
  }

  /* ---------- pénalités d'une voiture : actives et récentes, depuis le journal de la course ---------- */
  function penLabel(rec) {
    const why = (typeof Rules !== 'undefined' && Rules.WHY && Rules.WHY[rec.why]) || rec.why || '';
    const what = rec.k === 'dt' ? T('passage par les stands') : rec.k === 'sg' ? T('stop-and-go') :
      rec.k === 'tail' ? T('queue de file à la relance') : rec.k === 'demote' ? T('queue de tour au classement') :
      T('+{s} s', { s: rec.s || 0 });
    return T('{w} : {k}', { w: T(why), k: what }) + (rec.lap != null ? ' · ' + T('tour {n}', { n: (rec.lap | 0) + 1 }) : '');
  }
  function penalties(car) {
    const g = G(), log = (g && g.penLog) || [];
    const mine = log.filter((r) => r.id === car.id && r.why !== 'report');          /* la ligne de trace du retrait n'est pas une pénalité */
    mine.forEach((r, i) => { if (!r.rid) r.rid = 'p' + car.id + '-' + log.indexOf(r) + '-' + i; });
    return mine.map((rec) => {
      let active = false;
      if (!rec.removed && !rec.served) {
        if (rec.k === 'dt' || rec.k === 'sg') active = !!(car.pen && car.pen.why === rec.why && mine.filter((x) => (x.k === 'dt' || x.k === 'sg') && !x.removed && !x.served).pop() === rec);
        else if (rec.k === 's') active = (car.penS || 0) > 0;
        else if (rec.k === 'f') active = (car.penF || 0) > 0 || (car.finished && (car.penAdded || 0) > 0);
        else if (rec.k === 'tail') active = !!car._tailEnd;
        else if (rec.k === 'demote') active = (car._demote || 0) > 0;
      }
      return { rec, active, label: penLabel(rec) };
    }).reverse();
  }


  /* ---------- dump machine exhaustif (lecteur : une IA, voir docs/REPORTS.md) ---------- */
  const roundDeep = (v) => {
    if (typeof v === 'number') return isFinite(v) ? Math.round(v * 1000) / 1000 : null;
    if (Array.isArray(v)) return v.slice(0, 60).map(roundDeep);
    if (v && typeof v === 'object') {
      const o = {};
      for (const k in v) { try { o[k] = roundDeep(v[k]); } catch (e) { /* champ illisible : sauté */ } }
      return o;
    }
    return v;
  };
  /* tous les champs scalaires d'un objet, plus quelques sous-objets plats nommés : rien d'inventé, que du brut */
  function dump(obj, nested) {
    if (!obj || typeof obj !== 'object') return null;
    const o = {};
    for (const k in obj) {
      let v; try { v = obj[k]; } catch (e) { continue; }
      if (v === null || typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') o[k] = roundDeep(v);
      else if (nested && nested.includes(k) && v && typeof v === 'object' && !Array.isArray(v)) o[k] = dump(v, null);
      else if (Array.isArray(v) && v.length <= 12 && v.every((x) => x === null || ['number', 'boolean', 'string'].includes(typeof x))) o[k] = roundDeep(v);
    }
    return o;
  }
  const timeline = [];                     /* anneau léger : un échantillon joueur toutes les 250 ms, 24 s gardées */
  const consoleLog = [];
  ['error', 'warn'].forEach((lvl) => {
    const orig = console[lvl] && console[lvl].bind(console);
    if (!orig) return;
    console[lvl] = function () {
      try {
        consoleLog.push({ at: new Date().toISOString(), lvl, msg: Array.from(arguments).map((a) => String(a && a.message || a)).join(' ').slice(0, 300) });
        if (consoleLog.length > 30) consoleLog.shift();
      } catch (e) { /* le journal ne doit jamais casser le jeu */ }
      return orig.apply(null, arguments);
    };
  });
  setInterval(() => {
    const g = G();
    if (!g || !g.player || open) return;
    const R = g.race || {};
    if (R.state !== 'green' && R.state !== 'qualy' && R.state !== 'countdown') return;
    const c = g.player;
    timeline.push({
      t: num(g.time, 100), rank: c.rank, lap: (c.lapNo | 0) + 1, dist: num(c.dist, 10),
      s: c.pj ? num(c.pj.s, 10) : null, lat: c.pj ? num(c.pj.lat, 100) : null,
      x: num(c.x, 10), z: num(c.z, 10), th: num(c.th, 1000),
      vKmh: Math.round(Math.hypot(c.vx || 0, c.vz || 0) * 3.6),
      thr: num(c.thr, 100), brk: num(c.brk, 100), steer: num(c.steer, 100),
      gear: c.gear == null ? null : c.gear, rpm: c.rpm == null ? null : Math.round(c.rpm),
      tyreWearPct: Math.round((c.tire || 0) * 100), fuelL: num(c.fuel, 10),
      batteryPct: c.energy == null ? null : Math.round(c.energy), dmgPct: Math.round(c.dmg || 0),
      penS: c.penS || 0, penF: c.penF || 0, pen: c.pen ? c.pen.k + ':' + c.pen.why : null,
      flag: R.flag || null, fps: Math.round(g.fps || 0)
    });
    while (timeline.length > 96) timeline.shift();
  }, 250);

  /* ---------- contexte automatique de l'instant gelé ---------- */
  function context(car, pn) {
    const g = G(), R = g.race || {}, D = g.curDisc || {}, o = (g.profile && g.profile.opt) || {};
    const comp = (typeof COMP !== 'undefined' && COMP[car.comp | 0]) || null;
    const aides = {};
    for (const k of ['abs', 'tcs', 'steerAid', 'brakeAid', 'autogas', 'flash', 'catchup', 'phys', 'dmg']) if (o[k] != null) aides[k] = o[k];
    return {
      at: new Date().toISOString(),
      mode: g.netRun ? 'online' : (typeof Duo !== 'undefined' && Duo.on) ? 'split' + Duo.n : g.mode || 'quick',
      special: g.special ? g.special.id : null,
      discipline: D.id || null, disciplineName: D.name || null,
      track: (typeof Track !== 'undefined' && Track.id) || g.trackId || null,
      trackName: (typeof Track !== 'undefined' && Track.def && Track.def.name) || null,
      raceState: R.state || null, flag: R.flag || null,
      player: pn, carNum: car.num, carName: car.name,
      rank: car.rank || null, field: g.order ? g.order.filter((c) => !c.absent).length : null,
      lap: (car.lapNo | 0) + 1, laps: R.laps || null,
      raceTime: num(g.time, 10), greenTime: num(R.greenTime, 10),
      speedKmh: Math.round(Math.hypot(car.vx || 0, car.vz || 0) * 3.6),
      lastLap: num(car.lastLap, 1000), bestLap: num(car.bestLap, 1000),
      finishTime: num(car.finishTime, 1000), finished: !!car.finished, out: !!car.out,
      tyre: comp ? comp.name || comp.id || String(car.comp) : String(car.comp),
      tyreWearPct: Math.round((car.tire || 0) * 100), tyreTemp: num(car.tt),
      fuelL: num(car.fuel, 10), batteryPct: car.energy == null ? null : Math.round(car.energy),
      hybridPct: car.ers == null ? null : Math.round(car.ers),
      damagePct: Math.round(car.dmg || 0),
      penActive: { pen: car.pen || null, penS: car.penS || 0, penF: car.penF || 0, penTot: car.penTot || 0, penAdded: car.penAdded || 0, tailEnd: !!car._tailEnd, demote: car._demote || 0 },
      penLog: ((g.penLog || []).filter((r) => r.id === car.id)).map((r) => ({ why: r.why, k: r.k, s: r.s, lap: r.lap, removed: !!r.removed, served: !!r.served })),
      setup: car.S || g.plan || null,
      options: { quality: o.quality, cam: o.cam, units: o.units, lang: (typeof I18N !== 'undefined' && I18N.lang) || 'fr' },
      aides,
      seed: g.seed, version: version(),
      inputs: inputs.slice(-14),
      errors: (window.OVALIA_JOURNAL ? OVALIA_JOURNAL.list().slice(-6) : []),
      screen: { w: innerWidth, h: innerHeight, dpr: window.devicePixelRatio || 1, touch: !!(typeof Input !== 'undefined' && Input.state.touch), pad: !!(typeof Input !== 'undefined' && Input.state.pad) },
      schemaVersion: 1,
      snapshot: snapshot(car),
      timeline: timeline.slice(-96),
      events: {
        penLogAll: roundDeep((g.penLog || []).slice(-40)),
        stewards: roundDeep((g.stewards || []).slice(-40)),
        inquiries: ((R.inq || []).map((q) => ({ t: num(q.t, 100), why: q.why, d: q.d || '', vn: num(q.vn, 10), offId: q.off && q.off.id, vicId: q.vic && q.vic.id, done: !!q.done }))),
        moments: (typeof Moments !== 'undefined' && Moments.list ? roundDeep(Moments.list.slice(-30)) : [])
      },
      consoleLog: consoleLog.slice(-30)
    };
  }

  /* instant T complet : classement, toutes les voitures en brut, course, météo, appareil */
  function snapshot(car) {
    const g = G(), R = g.race || {};
    const order = (g.order || []).filter((c) => !c.absent);
    const lead = order[0];
    const gap = (c) => (lead && c !== lead && typeof Track !== 'undefined') ? num((lead.dist - c.dist), 10) : 0;
    let mem = null;
    try { if (performance.memory) mem = { usedMB: Math.round(performance.memory.usedJSHeapSize / 1048576), totalMB: Math.round(performance.memory.totalJSHeapSize / 1048576), limitMB: Math.round(performance.memory.jsHeapSizeLimit / 1048576) }; } catch (e) { mem = null; }
    return {
      units: { dist: 'm', speed: 'km/h in vKmh, m/s in vx/vz/vf', time: 's', angle: 'rad', temp: 'degC', fuel: 'L', pct: '0-100 unless tire 0-1' },
      classification: order.map((c) => ({
        rank: c.rank, id: c.id, num: c.num, name: c.name, isPlayer: c === g.player, isSubject: c === car,
        lap: (c.lapNo | 0) + 1, distM: num(c.dist, 10), gapToLeaderM: gap(c),
        lastLapS: num(c.lastLap, 1000), bestLapS: num(c.bestLap, 1000),
        finished: !!c.finished, finishPos: c.finishPos || null, finishTimeS: num(c.finishTime, 1000),
        out: !!c.out, gone: !!c.gone, pit: !!c.pit, penS: c.penS || 0, penF: c.penF || 0,
        pen: c.pen || null, dmgPct: Math.round(c.dmg || 0), tyreWearPct: Math.round((c.tire || 0) * 100)
      })),
      subjectCarRaw: dump(car, ['pj', 'dz', 'S', 'P', 'pen', 'ai']),
      allCarsRaw: (g.cars || []).filter((c) => !c.absent).map((c) => dump(c, ['pj', 'dz', 'pen'])),
      raceRaw: dump(R, null),
      gameRaw: dump(g, ['plan', 'stats', 'perf']),
      optionsRaw: dump((g.profile && g.profile.opt) || {}, null),
      weatherRaw: (typeof Weather !== 'undefined' ? dump(Weather, ['plan']) : null),
      trackRaw: (typeof Track !== 'undefined' ? Object.assign({ id: Track.id, totalM: num(Track.total, 10), halfWidthM: num(Track.HW, 100) }, dump(Track.def || {}, null)) : null),
      disciplineRaw: dump(g.curDisc || {}, null),
      camera: { mode: (typeof ChaseCam !== 'undefined' && ChaseCam.mode), x: g.camera ? num(g.camera.position.x, 10) : null, y: g.camera ? num(g.camera.position.y, 10) : null, z: g.camera ? num(g.camera.position.z, 10) : null, fov: g.camera ? num(g.camera.fov, 10) : null },
      inputState: (typeof Input !== 'undefined' ? dump(Input.state, null) : null),
      device: {
        ua: navigator.userAgent, lang: navigator.language, platform: navigator.platform || null,
        cores: navigator.hardwareConcurrency || null, deviceMemoryGB: navigator.deviceMemory || null,
        screenW: screen.width, screenH: screen.height, innerW: innerWidth, innerH: innerHeight,
        dpr: window.devicePixelRatio || 1, fps: Math.round(g.fps || 0), memory: mem,
        online: navigator.onLine, account: !!(typeof Online !== 'undefined' && Online.me),
        saveOk: (typeof Save !== 'undefined' ? !!Save.ok : null)
      },
      determinism: { seed: g.seed, note: 'same seed + same inputs should reproduce the race; timeline holds the last ~24 s at 4 Hz' }
    };
  }
  function version() {
    try {
      const s = document.querySelector('script[src*="15zzzsa-report"]');
      return 'OVALIA' + (s ? ' · ' + s.getAttribute('src') : '');
    } catch (e) { return 'OVALIA'; }
  }

  /* ---------- capture : canvas 3D redessiné dans la même image, HUD essentiel par-dessus, compressée ---------- */
  function capture(car, pn) {
    const g = G();
    try {
      if (g.render) g.render();
      const src = g.renderer && g.renderer.domElement;
      if (!src || !src.width) return { img: '', w: 0, h: 0, bytes: 0, nonEmpty: false };
      let scale = Math.min(1, 1280 / src.width, 720 / src.height);
      let url = '', w = 0, h = 0;
      for (let q = 0.74; q >= 0.4; q -= 0.12) {
        w = Math.max(2, Math.round(src.width * scale)); h = Math.max(2, Math.round(src.height * scale));
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        const x = cv.getContext('2d');
        x.fillStyle = '#0b1020'; x.fillRect(0, 0, w, h);
        x.save(); if (Miroir.on) { x.translate(w, 0); x.scale(-1, 1); } x.drawImage(src, 0, 0, w, h); x.restore();
        drawHud(x, w, h, car, pn);
        const mm = $id('minimap');
        if (mm && mm.width > 10 && mm.height > 10) {
          const mw = Math.round(Math.min(w * 0.22, 220)), mh = Math.round(mw * mm.height / mm.width);
          try { x.drawImage(mm, w - mw - 12, h - mh - 12, mw, mh); } catch (e) { /* minimap illisible : la capture reste valable */ }
        }
        url = cv.toDataURL('image/jpeg', q);
        if (url.length <= MAXIMG || scale <= 0.3) break;
        scale *= 0.75;
      }
      return { img: url, w, h, bytes: Math.round(url.length * 0.75), nonEmpty: url.length > 4000 };
    } catch (e) { return { img: '', w: 0, h: 0, bytes: 0, nonEmpty: false, error: String(e && e.message || e) }; }
  }
  function drawHud(x, w, h, car, pn) {
    const g = G(), R = g.race || {};
    const lines = [
      T('Joueur {n}', { n: pn }) + ' · P' + (car.rank || '?') + ' · ' + T('TOUR {a}/{b}', { a: Math.min((car.lapNo | 0) + 1, R.laps || 1), b: R.laps || '?' }),
      Math.round(Math.hypot(car.vx || 0, car.vz || 0) * 3.6) + ' km/h · ' + T('Pneus') + ' ' + Math.round((car.tire || 0) * 100) + ' % · ' + T('Dégâts') + ' ' + Math.round(car.dmg || 0) + ' %'
    ];
    const pen = penalties(car).filter((p) => p.active);
    if (pen.length) lines.push(T('Pénalité active : {p}', { p: pen[0].label }));
    const fs = Math.max(13, Math.round(h * 0.032)), pad = Math.round(fs * 0.7);
    x.font = '700 ' + fs + 'px system-ui, sans-serif';
    const tw = Math.max(...lines.map((l) => x.measureText(l).width));
    x.fillStyle = 'rgba(8,12,24,.72)';
    x.fillRect(pad, pad, tw + pad * 2, lines.length * fs * 1.35 + pad);
    x.fillStyle = '#f1f4fa'; x.textBaseline = 'top';
    lines.forEach((l, i) => x.fillText(l, pad * 2, pad * 1.4 + i * fs * 1.35));
  }

  /* ---------- gel et reprise ---------- */
  function freeze() {
    const g = G(); wasPaused = !!g.paused; netAI = false;
    if (g.netRun && typeof NetRace !== 'undefined' && NetRace.live) {
      /* en ligne, la course ne s'arrête pas : l'IA conduit pendant le report, comme pendant la pause */
      g.runPaused = true;
      const pl = g.player;
      if (pl && pl.ctrl === g.playerCtrl && !pl.finished && !pl.out) {
        AI.make(pl, g.rng, pl.pj.lat, false);
        pl.ctrl = (c, dt) => AI.control(c, dt, g);
        pl._repAI = 1; netAI = true;
      }
    } else if (!wasPaused) {
      g.paused = true;
      if (typeof Sound !== 'undefined' && Sound.hold) Sound.hold(true);
    }
  }
  function unfreeze() {
    const g = G(); if (!g) return;
    if (netAI) {
      const pl = g.player;
      if (pl && pl._repAI) { pl._repAI = 0; pl.ctrl = g.playerCtrl; pl.ai = null; }          /* toujours rendre le volant : aux stands ou arrivé, l'IA ne doit pas garder la voiture à la sortie (v7-E) */
      g.runPaused = !!g.paused;
      netAI = false;
    } else if (!wasPaused && g.paused) {
      g.paused = false;
      if (typeof Sound !== 'undefined' && Sound.hold) Sound.hold(false);
    }
  }

  /* ---------- retrait d'une pénalité : immédiat, expliqué, jamais silencieux ---------- */
  /* reclasser les arrivés au temps corrigé (même tri que Rules.finishPen) */
  function reclassify(g) {
    const fin = g.cars.filter((c) => c.finished && !c.absent);
    const laps = (c) => Math.round((c.finishDist || 0) / ((typeof Track !== 'undefined' && Track.total) || 1));
    fin.sort((a, b) => laps(b) - laps(a) || (a._demote ? 1 : 0) - (b._demote ? 1 : 0) || a.finishTime - b.finishTime)
      .forEach((c, i) => { c.finishPos = i + 1; if (c.rank) c.rank = c.finishPos; });
    return fin;
  }
  /* v7 · restauration complète quand c'est possible, y compris temps déjà perdu :
     - passage/stop-and-go déjà purgé : crédit du temps perdu dans la voie (Rules.laneLoss, +10 s d'arrêt pour un sg),
       appliqué au temps d'arrivée (tout de suite si arrivé, sinon à l'arrivée via _repCredit) puis reclassement ;
     - secondes déjà purgées à un arrêt : crédit du même montant ; secondes ajoutées au temps : retirées et reclassé ;
     - queue de tour : retirée et reclassé même après l'arrivée ; queue de file déjà relancée : crédit estimé
       d'après les places perdues depuis l'émission (0,7 s par place, plafond 15 s) ;
     - course de carrière déjà réglée (mais saison non terminée) : points de tous les arrivés dont la place bouge,
       prime de place, prime rival et primes d'équipe du patron sont recalculés en delta. Saison déjà terminée ou
       objectif sponsor touché : restauration partielle, dite comme telle. */
  function removePenalty(car, pn, item, explanation) {
    const g = G(), rec = item.rec, before = { penS: car.penS || 0, penF: car.penF || 0, pen: car.pen ? Object.assign({}, car.pen) : null, tailEnd: !!car._tailEnd, demote: car._demote || 0, finishTime: car.finishTime, finishPos: car.finishPos };
    const beforePos = {}; for (const c of g.cars) if (c.finished) beforePos[c.id] = c.finishPos;
    let restored = 'full', credit = 0;
    const lane = () => (typeof Rules !== 'undefined' && Rules.laneLoss ? Rules.laneLoss(g) : 20);
    if (rec.k === 'dt' || rec.k === 'sg') {
      if (car.pen && car.pen.why === rec.why) car.pen = null;
      else if (rec.served) credit = Math.round((lane() + (rec.k === 'sg' ? (Rules.SG_STOP || 10) : 0)) * 10) / 10;
      else restored = 'partial';          // convertie en secondes/queue de tour : c'est cette sanction-là qu'il faut retirer
    } else if (rec.k === 's') {
      const take = Math.min(car.penS || 0, rec.s || 0);
      car.penS = (car.penS || 0) - take;
      let left = (rec.s || 0) - take;
      if (left > 0 && car.finished && (car.penAdded || 0) > 0) { const t2 = Math.min(car.penAdded, left); car.penAdded -= t2; car.finishTime -= t2; left -= t2; }
      if (left > 0) credit = left;          // purgées pendant un arrêt : rendues en crédit de temps
    } else if (rec.k === 'f') {
      let left = rec.s || 0;
      const takeF = Math.min(car.penF || 0, left); car.penF = (car.penF || 0) - takeF; left -= takeF;
      if (left > 0 && car.finished && (car.penAdded || 0) > 0) { const t2 = Math.min(car.penAdded, left); car.penAdded -= t2; car.finishTime -= t2; left -= t2; }
      if (left > 0) credit = left;
    } else if (rec.k === 'tail') {
      if (car._tailEnd) car._tailEnd = false;
      else { const lost = Math.max(0, (car.finishPos || car.rank || 0) - (rec.rank || 0)); credit = Math.min(15, Math.round(lost * 0.7 * 10) / 10); if (!credit) restored = 'partial'; }
    } else if (rec.k === 'demote') {
      if ((car._demote || 0) > 0) car._demote--; else restored = 'partial';
    }
    if (credit > 0) {
      if (car.finished && isFinite(car.finishTime)) car.finishTime -= credit;
      else car._repCredit = Math.round(((car._repCredit || 0) + credit) * 10) / 10;          // appliqué à l'arrivée (branchement Rules.finishPen)
    }
    if (car.finished) reclassify(g);
    car.penTot = Math.max(0, (car.penTot || 0) - (rec.s || 0) - credit);
    rec.removed = true; rec.removedWhy = explanation; rec.removedAt = new Date().toISOString(); rec.credit = credit;
    g._repPen = (g._repPen || 0) + 1;
    g.penLog.push({ id: car.id, why: 'report', k: 'removed', s: rec.s || 0, of: rec.why, lap: car.lapNo, rid: 'rm-' + Date.now() });
    /* course de carrière déjà réglée : recalculer points et argent en delta, quand la saison n'est pas terminée */
    let adjusted = null;
    const cs = g.mode === 'career' && g.report && g.report.career, cr = g.career;
    if (cs && cr && car.id === 0 && car.finished && beforePos[0] && beforePos[0] !== car.finishPos) {
      if (cs.done) restored = 'partial';          // saison terminée : primes et montée déjà jugées
      else {
        const wk = typeof Weekend !== 'undefined' && Weekend.on(cr), mult = (g.venue && g.venue.pts) || 1;
        const ptsFor = (rank, out) => (wk ? Math.round(Weekend.points(cr.cat, cs.sprint ? 'sprint' : 'race', rank, out) * mult)
          : Career.racePoints(rank, out, cs.sprint ? mult * 0.35 : mult));
        let dPts = 0;
        for (const c of g.cars) {
          if (!c.finished || !beforePos[c.id] || beforePos[c.id] === c.finishPos || !cr.table[c.id]) continue;
          const d = ptsFor(c.finishPos, false) - ptsFor(beforePos[c.id], false);
          cr.table[c.id].p += d;
          if (!cs.sprint) { cr.table[c.id].w += (c.finishPos === 1) - (beforePos[c.id] === 1); cr.table[c.id].t += (c.finishPos <= 3) - (beforePos[c.id] <= 3); }
          if (c.id === 0) dPts = d;
        }
        cs.pts += dPts; cs.rank = car.finishPos; g.report.rank = car.finishPos;
        if (Array.isArray(cr.rr) && cr.rr.length) cr.rr[cr.rr.length - 1] = [car.finishPos, cs.pts];
        if (cr.last) { cr.last.rank = car.finishPos; cr.last.pts = cs.pts; }
        if (!cs.sprint && cr.totals) { cr.totals.wins += (car.finishPos === 1) - (beforePos[0] === 1); cr.totals.podiums += (car.finishPos <= 3) - (beforePos[0] <= 3); }
        /* argent : prime de place (même formule que Game.settleRace), prime rival, primes d'équipe du patron */
        const E = CFG.eco, sc = g.payScale ? g.payScale() : 1, nF = g.cars.filter((c) => !c.absent).length;
        const payFor = (rank) => { const rq = wk || nF < 2 || nF >= 22 ? rank : (rank - 0.5) * 22 / nF + 0.5;
          return Argent.pilot(cr) ? Argent.round(E.payTop * sc * Argent.bonusK(rq)) : Math.round((E.payBase + (E.payTop - E.payBase) * Math.pow(E.payDecay, rq - 1)) * sc / 10) * 10; };
        let dMoney = payFor(car.finishPos) - payFor(beforePos[0]);
        const newRival = cs.rivalRank && car.finishPos < cs.rivalRank ? Argent.rivalPay(cr, g.venue) : 0;
        dMoney += newRival - (g.report.rivalPay || 0); g.report.rivalPay = newRival; cs.beat = newRival > 0;
        if (typeof Patron !== 'undefined' && Patron.on(cr)) dMoney -= Patron.primAt(cr, car.finishPos) - Patron.primAt(cr, beforePos[0]);
        cr.money += dMoney; g.report.payPos += payFor(car.finishPos) - payFor(beforePos[0]); g.report.total += dMoney; g.report.money = cr.money;
        if (typeof Inter !== 'undefined') Inter.book(cr, 'race', dMoney);
        if ((g.sponsors || []).some((o) => o.kind === 'end')) restored = 'partial';          // objectif sponsor déjà jugé à l'ancienne place
        adjusted = { from: beforePos[0], to: car.finishPos, dPts, dMoney };
      }
    }
    /* marque de carrière persistée dans la sauvegarde (v7) : compteur + dernier retrait, bornés par le sanitiseur */
    let marked = false;
    if (g.mode === 'career' && cr && car.id === 0) {
      if (!cr.repPen || typeof cr.repPen !== 'object') cr.repPen = { n: 0, last: null };
      cr.repPen.n = (cr.repPen.n | 0) + 1;
      cr.repPen.last = { season: cr.season | 0, round: Math.max(0, (cr.round | 0) - (cs ? 1 : 0)), cat: cr.cat || '', track: (typeof Track !== 'undefined' && Track.id) || '',
        why: rec.why || '', k: rec.k, s: rec.s || 0, credit, restored, at: new Date().toISOString() };
      marked = true; if (g.persist) g.persist();
    }
    const after = { penS: car.penS || 0, penF: car.penF || 0, pen: car.pen, tailEnd: !!car._tailEnd, demote: car._demote || 0, finishTime: car.finishTime, finishPos: car.finishPos, credit, repCredit: car._repCredit || 0 };
    g.flagBanner = { txt: T('REPORT PÉNALITÉ'), cls: 'yel', until: g.time + 2.6 };
    g.toast(T('Pénalité retirée après report : course marquée, temps non classé.'), 3600);
    if (g.netRun && typeof NetRoom !== 'undefined' && NetRoom.on && NetRoom.host && NetRoom.say2 && !NetRoom.pub) {
      try { NetRoom.say2(null, T('Report pénalité : pénalité retirée par l’hôte ({p}).', { p: item.label }).slice(0, 120)); } catch (e) { /* salon public : texte libre refusé, le journal local garde la trace */ }
    }
    if (g.updateRanking) g.updateRanking();
    return { before, after, restored, credit, adjusted, marked, label: item.label, why: rec.why, k: rec.k, s: rec.s || 0, player: pn };
  }
  const onlineBlocked = () => {
    const g = G();
    return !!(g && g.netRun && typeof NetRoom !== 'undefined' && NetRoom.on && !NetRoom.host);
  };

  /* ---------- envoi Supabase : explicite seulement, compte connecté seulement ---------- */
  function account() { return (typeof Online !== 'undefined' && Online.cfg && Online.me) ? Online : null; }

  /* plafond avant envoi : le dump complet reste dans l'export local, l'envoi garde l'essentiel si c'est énorme */
  function cappedCtx(ctx) {
    try {
      if (JSON.stringify(ctx).length <= 200000) return ctx;
      const c = JSON.parse(JSON.stringify(ctx));
      if (c.snapshot) { delete c.snapshot.allCarsRaw; }
      c.timeline = (c.timeline || []).slice(-40);
      if (JSON.stringify(c).length > 200000 && c.snapshot) delete c.snapshot.subjectCarRaw;
      c.truncatedForSend = true;
      return c;
    } catch (e) { return ctx; }
  }
  async function send(rec) {
    const O = account();
    if (!O) { rec.sendState = 'local'; rec.sendMsg = 'guest'; saveRec(rec); return rec; }
    rec.sendState = 'sending'; saveRec(rec);
    try {
      if (!rec.server || !rec.server.id) {
        const r = await O.rpc('ovalia_bug_report', {
          p_secret: O.me.s, p_cat: rec.cat, p_sev: rec.sev, p_desc: rec.desc.slice(0, 2000),
          p_ctx: cappedCtx(rec.ctx), p_pen: rec.penalty || null, p_removed: !!rec.penalty,
          p_version: rec.ctx.version || '', p_seed: rec.ctx.seed == null ? null : String(rec.ctx.seed),
          p_player: rec.ctx.player || 1, p_has_image: !!rec.img
        }, 20000);
        if (!r || !r.id) throw new Error('ovalia:server');
        rec.server = { id: r.id, path: r.path || null, image: false };
        saveRec(rec);
      }
      if (rec.img && rec.server.path && !rec.server.image) {
        const blob = dataBlob(rec.img);
        const up = await fetch(O.cfg.url + '/storage/v1/object/ovalia-reports/' + rec.server.path, {
          method: 'POST',
          headers: { apikey: O.cfg.key, Authorization: 'Bearer ' + O.cfg.key, 'Content-Type': 'image/jpeg', 'x-upsert': 'false' },
          body: blob, credentials: 'omit', cache: 'no-store'
        });
        if (!up.ok) throw new Error('ovalia:storage');
        await O.rpc('ovalia_bug_report_image_done', { p_secret: O.me.s, p_id: rec.server.id }, 15000);
        rec.server.image = true;
      }
      rec.sendState = 'sent'; rec.sendMsg = ''; rec.sentAt = new Date().toISOString();
    } catch (e) {
      rec.sendState = rec.server && rec.server.id ? 'row-only' : 'failed';
      rec.sendMsg = String(e && (e.code || e.message) || 'server');
    }
    saveRec(rec);
    return rec;
  }

  /* ---------- export, partage, résumé ---------- */
  function dataBlob(url) {
    const m = /^data:([^;]+);base64,(.*)$/.exec(url || '');
    if (!m) return new Blob([], { type: 'image/jpeg' });
    const bin = atob(m[2]), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: m[1] });
  }
  function download(name, blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function exportJson(rec) {
    download('ovalia-report-' + rec.id + '.json', new Blob([JSON.stringify(rec, null, 2)], { type: 'application/json' }));
    if (rec.img) download('ovalia-report-' + rec.id + '.jpg', dataBlob(rec.img));
  }
  async function share(rec) {
    const txt = summary(rec);
    try {
      if (navigator.share) {
        const files = [];
        if (rec.img && navigator.canShare) {
          const b = dataBlob(rec.img);
          const f = new File([b], 'ovalia-report-' + rec.id + '.jpg', { type: 'image/jpeg' });
          if (navigator.canShare({ files: [f] })) files.push(f);
        }
        await navigator.share(files.length ? { title: 'OVALIA', text: txt, files } : { title: 'OVALIA', text: txt });
        return true;
      }
    } catch (e) { if (e && e.name === 'AbortError') return true; }
    exportJson(rec);
    return false;
  }
  function summary(rec) {
    const c = rec.ctx || {};
    return ['OVALIA · ' + rec.cat + ' · ' + rec.sev, rec.desc,
      [c.disciplineName || c.discipline, c.trackName || c.track, 'P' + (c.rank || '?'), T('tour {n}', { n: c.lap || '?' })].filter(Boolean).join(' · '),
      rec.penalty ? T('Pénalité retirée : {p}', { p: rec.penalty.label }) : '',
      T('Graine {s}', { s: c.seed })].filter(Boolean).join('\n');
  }

  /* ---------- panneau ---------- */
  function build() {
    if (root) return root;
    root = el('div', 'reproot'); root.id = 'reportPanel';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', T('Signaler un bug ou une pénalité injuste'));
    const card = el('div', 'repcard');
    const head = el('div', 'rephead');
    els.title = el('h2', '', T('Signaler un bug ou une pénalité injuste'));
    els.close = btn(T('Fermer'), 'alt', () => close());
    els.close.dataset.nav = 'back';
    head.append(els.title, els.close);
    els.frozen = el('p', 'repnote');
    els.img = el('img', 'repimg'); els.img.alt = T('Capture de l’instant signalé');
    els.imgInfo = el('p', 'repnote');
    const grid = el('div', 'repgrid');
    const field = (label, control) => {
      const w = el('label', 'repfield');
      w.append(el('span', '', label), control);
      return w;
    };
    els.player = el('select', 'repin');
    els.cat = el('select', 'repin');
    [['bug', T('Bug')], ['penalty', T('Pénalité injuste')], ['other', T('Autre')]].forEach(([v, t]) => {
      const o = el('option', '', t); o.value = v; els.cat.appendChild(o);
    });
    els.sev = el('select', 'repin');
    [['low', T('Gênant')], ['mid', T('Important')], ['high', T('Bloquant')]].forEach(([v, t]) => {
      const o = el('option', '', t); o.value = v; els.sev.appendChild(o);
    });
    els.sev.value = 'mid';
    grid.append(field(T('Joueur concerné'), els.player), field(T('Catégorie'), els.cat), field(T('Gravité'), els.sev));
    els.penBox = el('div', 'reppen');
    els.descLab = el('label', 'repfield');
    els.descLab.appendChild(el('span', '', T('Description (obligatoire pour retirer une pénalité)')));
    els.desc = el('textarea', 'repin repdesc');
    els.desc.rows = 4; els.desc.maxLength = 2000;
    els.desc.placeholder = T('Que s’est-il passé ? Que devait-il se passer ?');
    els.descLab.appendChild(els.desc);
    els.privacy = el('label', 'repcheck');
    els.privacyBox = el('input'); els.privacyBox.type = 'checkbox';
    els.privacy.append(els.privacyBox, el('span', '', T('J’ai compris : si j’envoie, la capture et le contexte partent sur le serveur du jeu. La capture peut montrer mon pseudo et la discussion.')));
    els.msg = el('p', 'repmsg'); els.msg.setAttribute('role', 'status'); els.msg.setAttribute('aria-live', 'polite');
    const actions = el('div', 'repactions');
    els.save = btn(T('Enregistrer sur cet appareil'), '', () => submit(false));
    els.send = btn(T('Enregistrer et envoyer'), 'main', () => submit(true));
    els.exportB = btn(T('Exporter JSON + image'), 'alt', () => { const r = makeRec(); if (r) exportJson(r); });
    els.shareB = btn(T('Partager'), 'alt', async () => { const r = makeRec(); if (r) await share(r); });
    els.copyB = btn(T('Copier le résumé'), 'alt', async () => {
      const r = makeRec(); if (!r) return;
      try { await navigator.clipboard.writeText(summary(r)); say(T('Résumé copié.')); }
      catch (e) { say(T('Copie impossible ici : utilise Exporter.')); }
    });
    actions.append(els.save, els.send, els.exportB, els.shareB, els.copyB);
    els.listTitle = el('h3', '', T('Rapports enregistrés sur cet appareil'));
    els.list = el('div', 'replist');
    card.append(head, els.frozen, els.img, els.imgInfo, grid, els.penBox, els.descLab, els.privacy, els.msg, actions, els.listTitle, els.list);
    root.appendChild(card);
    document.body.appendChild(root);
    els.player.addEventListener('change', () => refresh(true));
    els.cat.addEventListener('change', () => renderPens());
    els.privacyBox.addEventListener('change', () => syncSend());
    root.addEventListener('pointerdown', (e) => { if (e.target === root) close(); });
    return root;
  }
  function say(t) { if (els.msg) els.msg.textContent = t || ''; }
  function curPlayer() {
    const list = players();
    return list[Math.min(list.length - 1, Math.max(0, +els.player.value || 0))] || list[0];
  }
  function syncSend() {
    const O = account();
    els.send.disabled = !O || !els.privacyBox.checked;
    els.send.title = O ? '' : T('Connecte un compte pour envoyer ; sans compte, le rapport reste sur cet appareil.');
  }
  function renderPens() {
    els.penBox.textContent = '';
    if (els.cat.value !== 'penalty') return;
    const p = curPlayer(); if (!p) return;
    els.penBox.appendChild(el('h3', '', T('Pénalités de ce joueur')));
    if (onlineBlocked()) {
      els.penBox.appendChild(el('p', 'repnote', T('En ligne, seul l’hôte peut retirer une pénalité. Tu peux quand même enregistrer et envoyer ce report.')));
    }
    const list = penalties(p.car);
    if (!list.length) {
      els.penBox.appendChild(el('p', 'repnote', T('Aucune pénalité pour ce joueur dans cette course.')));
      return;
    }
    for (const item of list) {
      const row = el('div', 'reppenrow');
      const state = item.rec.removed ? T('déjà retirée') : item.rec.served ? T('déjà purgée') : item.active ? T('active') : T('récente');
      row.appendChild(el('span', '', item.label + ' · ' + state));
      if (!item.rec.removed && !onlineBlocked()) {          /* v7 : même purgée, elle peut être retirée (crédit du temps perdu) */
        row.appendChild(btn(T('Retirer cette pénalité'), 'danger', () => withdraw(item)));
      }
      els.penBox.appendChild(row);
    }
    els.penBox.appendChild(el('p', 'repnote', T('Retirer une pénalité crée le report en même temps, marque la course et rend le temps non classé. Rien n’est retiré en silence.')));
  }
  function withdraw(item) {
    const explanation = els.desc.value.trim();
    if (explanation.length < 4) {
      say(T('Explique d’abord pourquoi cette pénalité est injuste : le retrait est bloqué sans explication.'));
      els.desc.focus();
      return;
    }
    const p = curPlayer();
    const res = removePenalty(p.car, p.n, item, explanation);
    snap.penalty = res;
    snap.ctx = context(p.car, p.n);
    renderPens();
    say(res.restored === 'full'
      ? (res.credit > 0 ? T('Pénalité retirée : {s} s de crédit rendent le temps perdu, classement et points recalculés. Enregistre ou envoie le report pour garder la trace.', { s: String(res.credit).replace('.', ',') })
        : T('Pénalité retirée. Enregistre ou envoie le report pour garder la trace.'))
      : T('Pénalité retirée, restauration partielle : une partie du temps ou des gains déjà réglés ne peut pas être recalculée. Enregistre ou envoie le report.'));
  }
  function renderList() {
    els.list.textContent = '';
    const list = load().slice().reverse();
    if (!list.length) { els.list.appendChild(el('p', 'repnote', T('Aucun rapport enregistré pour le moment.'))); return; }
    for (const r of list) {
      const row = el('div', 'replistrow');
      const state = r.sendState === 'sent' ? T('envoyé') : r.sendState === 'row-only' ? T('envoyé sans la capture') :
        r.sendState === 'failed' ? T('envoi échoué, gardé ici') : T('sur cet appareil');
      row.appendChild(el('span', '', new Date(r.at).toLocaleString() + ' · ' + r.cat + ' · ' + state + ' · ' + esc(r.desc).slice(0, 60)));
      if (r.sendState !== 'sent' && account()) row.appendChild(btn(T('Renvoyer'), 'alt sm', async () => { await send(r); renderList(); say(r.sendState === 'sent' ? T('Report envoyé. Merci !') : T('Envoi toujours impossible : le report reste sur cet appareil.')); }));
      row.appendChild(btn(T('Exporter'), 'alt sm', () => exportJson(r)));
      row.appendChild(btn(T('Supprimer'), 'alt sm', () => { store(load().filter((x) => x.id !== r.id)); renderList(); }));
      els.list.appendChild(row);
    }
  }
  function refresh(recapture) {
    const p = curPlayer(); if (!p) return;
    if (recapture || !snap) {
      const cap = capture(p.car, p.n);
      snap = { img: cap.img, imgW: cap.w, imgH: cap.h, imgBytes: cap.bytes, nonEmpty: cap.nonEmpty, ctx: context(p.car, p.n), penalty: snap && snap.penalty && snap.penalty.player === p.n ? snap.penalty : null };
    }
    els.img.src = snap.img || '';
    els.img.style.display = snap.img ? '' : 'none';
    els.imgInfo.textContent = snap.img
      ? T('Capture {w}×{h}, {k} Ko, avec le HUD essentiel. Contexte joint : mode, circuit, position, tour, pneus, carburant ou batterie, dégâts, pénalités, réglages, graine et dernières erreurs.', { w: snap.imgW, h: snap.imgH, k: Math.max(1, Math.round(snap.imgBytes / 1024)) })
      : T('Capture impossible sur cet appareil : le contexte part quand même si tu envoies.');
    renderPens();
    renderList();
    syncSend();
  }
  function makeRec() {
    const p = curPlayer(); if (!p || !snap) return null;
    if (snap.recId) { const old = load().find((r) => r.id === snap.recId); if (old) return old; }
    const rec = {
      schemaVersion: 1,
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      at: new Date().toISOString(), cat: els.cat.value, sev: els.sev.value,
      desc: els.desc.value.trim(), ctx: snap.ctx, penalty: snap.penalty || null,
      img: snap.img || '', imgW: snap.imgW, imgH: snap.imgH, imgBytes: snap.imgBytes,
      sendState: 'local', sendMsg: '', server: null
    };
    snap.recId = rec.id;
    saveRec(rec);
    return rec;
  }
  async function submit(doSend) {
    const desc = els.desc.value.trim();
    if (els.cat.value === 'penalty' && snap && snap.penalty && desc.length < 4) {
      say(T('Explique d’abord pourquoi cette pénalité est injuste : le retrait est bloqué sans explication.'));
      els.desc.focus(); return;
    }
    if (!desc) { say(T('Écris une petite description : sans elle, le report ne sert à rien.')); els.desc.focus(); return; }
    const rec = makeRec(); if (!rec) return;
    rec.cat = els.cat.value; rec.sev = els.sev.value; rec.desc = desc;
    saveRec(rec); renderList();
    if (!doSend) { say(T('Report enregistré sur cet appareil. Rien n’a été envoyé.')); return; }
    if (!account()) { say(T('Sans compte, rien ne part : le rapport reste sur cet appareil. Connecte un compte puis renvoie-le depuis la liste.')); return; }
    if (!els.privacyBox.checked) { say(T('Coche d’abord la case vie privée pour envoyer.')); return; }
    els.send.disabled = true;
    say(T('Envoi en cours…'));
    await send(rec);
    renderList(); syncSend();
    say(rec.sendState === 'sent' ? T('Report envoyé. Merci !') :
      rec.sendState === 'row-only' ? T('Report envoyé, mais pas la capture : réessaie avec Renvoyer, tout est gardé ici.') :
      T('Envoi impossible pour le moment (serveur pas encore prêt ou pas de connexion) : le report reste sur cet appareil, renvoie-le plus tard.'));
  }

  /* ---------- ouverture, fermeture ---------- */
  function openPanel(playerIdx) {
    const g = G(); if (!g || !g.player || open) return false;
    /* seulement en course (ou en pause de course) : dans les menus, la photo, le replay ou le flashback,
       le panneau gèlerait un instant qui n'existe pas et montrerait les pénalités d'une autre course */
    const st = g.race && g.race.state;
    if (!['grid', 'countdown', 'green', 'qualy', 'finished'].includes(st) || document.body.classList.contains('inmenu') ||
        (typeof Photo !== 'undefined' && Photo.on) || (typeof Replay !== 'undefined' && Replay.on && Replay.on.v) ||
        (typeof Flashback !== 'undefined' && Flashback.on)) {
      if (g.toast) g.toast(T('Signaler un bug : pendant une course, avec {k} ou le menu pause.', { k: (typeof Input !== 'undefined' && Input.keyLabel) ? Input.keyLabel('report') : 'F9' }), 3000);
      return false;
    }
    build();
    lastFocus = document.activeElement;
    freeze();
    open = true;
    document.body.classList.add('reportopen');
    root.classList.add('on');
    els.title.textContent = T('Signaler un bug ou une pénalité injuste');
    els.close.textContent = T('Fermer');
    els.frozen.textContent = g.netRun
      ? T('En ligne, la course continue et l’ordinateur conduit pour toi pendant le report.')
      : (typeof Duo !== 'undefined' && Duo.on)
        ? T('Écran partagé : pause commune, tout le monde attend. Choisis le joueur concerné.')
        : T('Course en pause : l’instant est gelé, prends ton temps.');
    els.player.textContent = '';
    players().forEach((p, i) => {
      const o = el('option', '', T('Joueur {n}', { n: p.n }) + (p.car.name ? ' · ' + p.car.name : ''));
      o.value = i; els.player.appendChild(o);
    });
    els.player.value = Math.min(players().length - 1, Math.max(0, playerIdx || 0));
    els.cat.value = penalties(curPlayer().car).some((p) => p.active) ? 'penalty' : 'bug';
    els.desc.value = ''; els.privacyBox.checked = false;
    snap = null;
    refresh(true);
    say('');
    setTimeout(() => { try { if (!(typeof Input !== 'undefined' && Input.state.touch)) els.desc.focus({ preventScroll: true }); } catch (e) { /* tactile : pas de clavier forcé */ } }, 60);
    return true;
  }
  function close() {
    if (!open) return;
    open = false;
    root.classList.remove('on');
    document.body.classList.remove('reportopen');
    unfreeze();
    if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) { /* rien */ }
  }
  function toggle() { if (open) close(); else openPanel(0); }

  /* bouton tactile discret, dans la barre de course existante */
  function touchButton() {
    const bar = $id('tBar');
    if (!bar || $id('tbReport')) return;
    const b = el('div', 'tbb'); b.id = 'tbReport';
    b.setAttribute('role', 'button');
    b.dataset.lab = 'Signaler un bug';
    b.setAttribute('aria-label', T('Signaler un bug ou une pénalité injuste'));
    b.textContent = '⚑';
    b.style.fontSize = '19px'; b.style.color = '#ffd23f';
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); toggle(); });
    bar.appendChild(b);
  }

  /* ---------- branchements ---------- */
  if (typeof Input !== 'undefined') Input.on('report', toggle);
  window.addEventListener('keydown', (e) => {
    inputs.push(e.code); if (inputs.length > 30) inputs.shift();
    if (!open) return;
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
    const t = e.target;
    const typing = t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '');
    if (typing && e.code !== 'Tab') e.stopImmediatePropagation();          /* écrire la description ne conduit pas la voiture */
  }, true);
  window.addEventListener('pointerdown', (e) => {
    inputs.push('touch:' + (e.target && e.target.id || 'screen')); if (inputs.length > 30) inputs.shift();
  }, true);

  /* le panneau compte comme un écran ouvert : navigation manette et clavier, pas de pause surprise */
  if (typeof Game !== 'undefined' && Game.overlayOpen) {
    const oo = Game.overlayOpen;
    Game.overlayOpen = function () { return open || oo.call(this); };
  }
  /* nouvelle course : la marque « report pénalité » repart de zéro */
  if (typeof Game !== 'undefined' && Game.startRace) {
    const sr = Game.startRace;
    Game.startRace = function () { this._repPen = 0; const r = sr.apply(this, arguments); for (const c of this.cars || []) { c._repCredit = 0; c._repCredited = 0; } return r; };
  }
  /* crédit de temps d'un report : appliqué à l'arrivée, avant le classement final et les points */
  if (typeof Rules !== 'undefined' && Rules.finishPen) {
    const fp = Rules.finishPen;
    Rules.finishPen = function (g, c) {
      const r = fp.call(this, g, c);
      if (c && c._repCredit > 0 && c.finished && isFinite(c.finishTime)) { c.finishTime -= c._repCredit; c._repCredited = c._repCredit; c._repCredit = 0; }
      if (g.cars && g.cars.some((x) => x._repCredited > 0)) reclassify(g);          /* les arrivées suivantes se reclassent aussi au temps crédité */
      return r;
    };
  }
  /* temps classé seulement sans retrait : le record contre-la-montre ne part pas après un retrait */
  if (typeof Game !== 'undefined' && Game.olRecord) {
    const ol = Game.olRecord;
    Game.olRecord = function (t) {
      if (this._repPen) { this.toast(T('Temps non classé : une pénalité a été retirée après report dans cette course.'), 3600); return; }
      return ol.call(this, t);
    };
  }
  /* pénalité purgée aux stands : le journal le sait, le panneau ne propose plus de la retirer */
  if (typeof Rules !== 'undefined' && Rules.served) {
    const sv = Rules.served;
    Rules.served = function (g, car) {
      const log = (g && g.penLog) || [];
      for (let i = log.length - 1; i >= 0; i--) {
        const r = log[i];
        if (r.id === car.id && (r.k === 'dt' || r.k === 'sg') && !r.removed && !r.served) { r.served = true; break; }
      }
      return sv.call(this, g, car);
    };
  }
  document.addEventListener('DOMContentLoaded', touchButton);
  setTimeout(touchButton, 800);

  return {
    openPanel, close, toggle, send, load, penalties, context, capture, removePenalty,
    get open() { return open; },
    get snap() { return snap; }
  };
})();
window.Report = Report;

/* traductions anglaises du panneau (le français du code sert de clé, comme partout) */
Object.assign(I18N.en, {
  'passage par les stands': 'drive-through', 'stop-and-go': 'stop-and-go',
  'queue de file à la relance': 'back of the longest line at the restart', 'queue de tour au classement': 'back of the lap in the classification',
  '+{s} s': '+{s}s', '{w} : {k}': '{w}: {k}', 'tour {n}': 'lap {n}', 'Joueur {n}': 'Player {n}', 'TOUR {a}/{b}': 'LAP {a}/{b}',
  'Pneus': 'Tyres', 'Dégâts': 'Damage', 'Pénalité active : {p}': 'Active penalty: {p}',
  'REPORT PÉNALITÉ': 'PENALTY REPORT',
  'Pénalité retirée après report : course marquée, temps non classé.': 'Penalty removed after report: race flagged, time not classified.',
  'Report pénalité : pénalité retirée par l’hôte ({p}).': 'Penalty report: penalty removed by the host ({p}).',
  'Pénalité retirée : {p}': 'Penalty removed: {p}', 'Graine {s}': 'Seed {s}',
  'Signaler un bug': 'Report a bug',
  'Signaler un bug ou une pénalité injuste': 'Report a bug or an unfair penalty',
  'Signaler un bug / pénalité injuste': 'Report a bug / unfair penalty',
  'Fermer': 'Close', 'Capture de l’instant signalé': 'Screenshot of the reported moment',
  'Bug': 'Bug', 'Pénalité injuste': 'Unfair penalty', 'Autre': 'Other',
  'Gênant': 'Annoying', 'Important': 'Important', 'Bloquant': 'Blocking',
  'Joueur concerné': 'Player concerned', 'Catégorie': 'Category', 'Gravité': 'Severity',
  'Description (obligatoire pour retirer une pénalité)': 'Description (required to remove a penalty)',
  'Que s’est-il passé ? Que devait-il se passer ?': 'What happened? What should have happened?',
  'J’ai compris : si j’envoie, la capture et le contexte partent sur le serveur du jeu. La capture peut montrer mon pseudo et la discussion.': 'I understand: if I send, the screenshot and context go to the game server. The screenshot may show my nickname and the chat.',
  'Enregistrer sur cet appareil': 'Save on this device', 'Enregistrer et envoyer': 'Save and send',
  'Exporter JSON + image': 'Export JSON + image', 'Partager': 'Share', 'Copier le résumé': 'Copy summary',
  'Résumé copié.': 'Summary copied.', 'Copie impossible ici : utilise Exporter.': 'Copy is not available here: use Export.',
  'Rapports enregistrés sur cet appareil': 'Reports saved on this device',
  'Connecte un compte pour envoyer ; sans compte, le rapport reste sur cet appareil.': 'Sign in with an account to send; without one, the report stays on this device.',
  'Pénalités de ce joueur': 'This player’s penalties',
  'En ligne, seul l’hôte peut retirer une pénalité. Tu peux quand même enregistrer et envoyer ce report.': 'Online, only the host can remove a penalty. You can still save and send this report.',
  'Aucune pénalité pour ce joueur dans cette course.': 'No penalty for this player in this race.',
  'déjà retirée': 'already removed', 'déjà purgée': 'already served', 'active': 'active', 'récente': 'recent',
  'Retirer cette pénalité': 'Remove this penalty',
  'Retirer une pénalité crée le report en même temps, marque la course et rend le temps non classé. Rien n’est retiré en silence.': 'Removing a penalty creates the report at the same time, flags the race and makes the time unclassified. Nothing is removed silently.',
  'Explique d’abord pourquoi cette pénalité est injuste : le retrait est bloqué sans explication.': 'First explain why this penalty is unfair: removal is blocked without an explanation.',
  'Pénalité retirée. Enregistre ou envoie le report pour garder la trace.': 'Penalty removed. Save or send the report to keep the record.',
  'Pénalité retirée, restauration partielle : le temps déjà perdu en piste ne peut pas être rendu. Enregistre ou envoie le report.': 'Penalty removed, partial restoration: time already lost on track cannot be given back. Save or send the report.',
  'Aucun rapport enregistré pour le moment.': 'No saved report yet.',
  'envoyé': 'sent', 'envoyé sans la capture': 'sent without the screenshot', 'envoi échoué, gardé ici': 'send failed, kept here', 'sur cet appareil': 'on this device',
  'Renvoyer': 'Send again', 'Report envoyé. Merci !': 'Report sent. Thank you!',
  'Envoi toujours impossible : le report reste sur cet appareil.': 'Sending still impossible: the report stays on this device.',
  'Exporter': 'Export', 'Supprimer': 'Delete',
  'Capture {w}×{h}, {k} Ko, avec le HUD essentiel. Contexte joint : mode, circuit, position, tour, pneus, carburant ou batterie, dégâts, pénalités, réglages, graine et dernières erreurs.': 'Screenshot {w}×{h}, {k} KB, with the essential HUD. Attached context: mode, track, position, lap, tyres, fuel or battery, damage, penalties, settings, seed and latest errors.',
  'Capture impossible sur cet appareil : le contexte part quand même si tu envoies.': 'Screenshot impossible on this device: the context is still sent if you send.',
  'Écris une petite description : sans elle, le report ne sert à rien.': 'Write a short description: without it, the report is useless.',
  'Report enregistré sur cet appareil. Rien n’a été envoyé.': 'Report saved on this device. Nothing was sent.',
  'Sans compte, rien ne part : le rapport reste sur cet appareil. Connecte un compte puis renvoie-le depuis la liste.': 'Without an account, nothing is sent: the report stays on this device. Sign in, then send it again from the list.',
  'Coche d’abord la case vie privée pour envoyer.': 'Tick the privacy box first to send.',
  'Envoi en cours…': 'Sending…',
  'Report envoyé, mais pas la capture : réessaie avec Renvoyer, tout est gardé ici.': 'Report sent, but not the screenshot: try Send again, everything is kept here.',
  'Envoi impossible pour le moment (serveur pas encore prêt ou pas de connexion) : le report reste sur cet appareil, renvoie-le plus tard.': 'Sending impossible right now (server not ready yet or no connection): the report stays on this device, send it again later.',
  'En ligne, la course continue et l’ordinateur conduit pour toi pendant le report.': 'Online, the race continues and the computer drives for you during the report.',
  'Écran partagé : pause commune, tout le monde attend. Choisis le joueur concerné.': 'Split screen: shared pause, everyone waits. Pick the player concerned.',
  'Course en pause : l’instant est gelé, prends ton temps.': 'Race paused: the moment is frozen, take your time.',
  'Temps non classé : une pénalité a été retirée après report dans cette course.': 'Time not classified: a penalty was removed after a report in this race.',
  'Signaler un bug : pendant une course, avec {k} ou le menu pause.': 'Report a bug: during a race, with {k} or the pause menu.'
});

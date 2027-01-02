#!/usr/bin/env node
'use strict';
/* Banc de la radio (refonte R3) : observateur, ingénieur, file d'attente des voix.
   Usage : node tools/harness/radio.js [--out=dossier] [--only=1,4]
   10 courses (ovales, routiers, Grand Prix, Hypercars, Formule électrique, camions, terre ; 5 en français, 5 en anglais), pilote automatique.
   La synthèse vocale du navigateur est remplacée par une voix simulée qui parle au rythme du jeu (0,35 s + 60 ms par caractère) :
   - chevauchement : une voix lancée pendant qu'une autre parle encore (sans coupure volontaire) ; un encadré qui affiche un message
     alors que le précédent n'est pas fini ;
   - fausse annonce : au moment où un message s'affiche, le banc recalcule la situation par ses propres moyens (positions en 3D et cap
     de la voiture pour les côtés, temps de passage réels pour les écarts, etc.) et compare ;
   - niveaux de bavardage : en « silencieux », rien que les réponses ; en « essentiel », aucun message de niveau « complet » ;
   - langue : en anglais, voix en-US, aucun texte radio sans traduction.
   Scénarios forcés : une voiture qui s'arrête en piste (accident devant), un joueur lent qui se fait prendre un tour (drapeau bleu),
   un plan d'arrêt (fenêtre, « box »), une averse programmée (question météo). */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', 'radio-out'), only = arg('only', '').split(',').filter(Boolean).map(Number);
const fails = [], ok = (c, msg) => { console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + msg); if (!c) fails.push(msg); };

/* voix simulée : horloge = celle de la radio (Chatter.state.t), donc au rythme de la simulation */
const FAKE = () => {
  const clock = () => { try { return Chatter.state ? Chatter.state.t : 0; } catch (e) { return 0; } };
  const st = { log: [], overlap: 0, cancels: 0, end: -1 };
  const ss = {
    get speaking() { return st.end > 0 && clock() < st.end; }, get pending() { return false; },
    getVoices() { return [{ name: 'Test fr', lang: 'fr-FR', localService: true }, { name: 'Test en', lang: 'en-US', localService: true }]; },
    addEventListener() {}, removeEventListener() {},
    speak(u) { const t = clock(); if (this.speaking) st.overlap++; st.end = t + 0.35 + u.text.length * 0.06 / (u.rate || 1); st.log.push({ t: +t.toFixed(2), end: +st.end.toFixed(2), lang: u.lang, text: u.text }); },
    cancel() { if (this.speaking) { st.cancels++; const l = st.log[st.log.length - 1]; if (l) l.cut = +clock().toFixed(2); } st.end = -1; }
  };
  Object.defineProperty(window, 'speechSynthesis', { value: ss, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  window.__speech = st;
};

const JOBS = [
  { n: 1, disc: 'stock', tid: 'short', lang: 1, laps: 30, sec: 200, chat: 2, note: 'ovale court, peloton serré' },
  { n: 2, disc: 'stock', tid: 'super', lang: 2, laps: 8, sec: 320, chat: 2, gapEach: true, note: 'super-ovale, écart à chaque tour' },
  { n: 3, disc: 'gp', tid: 'road', lang: 1, laps: 6, sec: 260, chat: 2, plan: true, note: 'Grand Prix, plan d\'arrêt forcé' },
  { n: 4, disc: 'hyper', tid: 'roval', lang: 2, laps: 6, sec: 200, chat: 2, note: 'Hypercars, roval' },
  { n: 5, disc: 'fe', tid: 'city', lang: 2, laps: 6, sec: 200, chat: 2, note: 'Formule électrique, ville' },
  { n: 6, disc: 'truck', tid: 'inter', lang: 2, laps: 8, sec: 200, chat: 1, note: 'camions, niveau essentiel' },
  { n: 7, disc: 'indy', tid: 'super', lang: 2, laps: 8, sec: 180, chat: 0, note: 'monoplaces sur ovale, niveau silencieux' },
  { n: 8, disc: 'stock', tid: 'short', lang: 1, laps: 30, sec: 330, chat: 2, slow: true, wreck: true, note: 'joueur lent (drapeau bleu), voiture arrêtée' },
  { n: 9, disc: 'gp', tid: 'vallon', lang: 1, laps: 6, sec: 240, chat: 2, rain: true, note: 'Grand Prix, averse programmée' },
  { n: 10, disc: 'dirt', tid: 'dirt', lang: 1, laps: 10, sec: 180, chat: 2, note: 'terre' }
];

async function run(br, J) {
  const storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, phys: 1, lang: J.lang, msgs: 1, radio: 2, cast: 2, chat: J.chat, weather: J.rain ? 1 : 0, vvoice: 3 }, meta: { tuto: 1 } }) };
  const o = await L.open(br, 'menu=0&fixedres=1&seed=' + (10 + J.n), { storage, init: FAKE, viewport: { width: 1280, height: 720 } });
  const r = await o.page.evaluate((J) => {
    const G = NASDES.Game, AI = NASDES.AI || window.AI; Voix.on = false;          // les enregistrements parlent en temps réel (banc voix.js) ; ici, la voix simulée suit la simulation
    G.setMode('quick'); Save.quick.last.field = 20; Save.quick.last.phys = 1; G.raceDiscId = J.disc; G.trackOverride = J.tid; G.startRace(J.n); G.race.laps = J.laps;
    const p = G.player; AI.make(p, G.rng, 0, false);
    p.ctrl = (c, d) => { AI.control(c, d, G); if (J.slow && Math.hypot(c.vx, c.vz) > 30) c.thr = 0; /* joueur bridé à 30 m/s : il se fait prendre un tour */ };
    if (J.rain) { const P = Weather.plan; P.rainAt = 70; P.rainEnd = 170; P.peak = 0.8; }
    Radio.gapEach = !!J.gapEach;
    const LV = Chatter.LEVEL, dt = 1 / 60, rep = { checked: 0, bad: [], unchecked: {}, keys: {}, shown: 0, asked: 0, posts: 0, drops: 0, cuts: 0, levelBad: [], missing: [], spot: 0, gapErr: [] };
    /* temps de passage réels : pour chaque voiture, l'instant où elle a franchi chaque tranche de 5 m de distance */
    const pass = G.cars.map(() => new Map()), now = () => G.time;
    const realGap = (a, b) => { const k = Math.floor(b.dist / 5), t = pass[a.idx].get(k); return t == null ? null : now() - t; };
    const COMP_ = (k) => (COMP[k] || COMP[1]);
    let fLap = p.lapNo, fAt = p.fuel, fUsed = 0; const fuelLap = () => fUsed > 0.5 ? fUsed : FUEL.lps * RaceK.fuel * lapRef(Track.def, G.curDisc);
    /* la situation recalculée par le banc */
    function sidesWorld(wide) {
      let l = false, r = false; const sn = Math.sin(p.th), cs = Math.cos(p.th), F = wide ? 6.8 : 4.4, A = wide ? 0.7 : 1.3, B = wide ? 6.2 : 4.8;
      for (const c of G.cars) { if (c === p || c.gone || c.absent || c.pit || c.finished) continue; const rx = c.x - p.x, rz = c.z - p.z, fwd = rx * sn + rz * cs, lat = rx * cs - rz * sn; if (Math.abs(fwd) > F || Math.abs(lat) < A || Math.abs(lat) > B) continue; if (lat > 0) l = true; else r = true; }
      return { l, r };
    }
    const truth = {
      spotL: (it) => sidesWorld(true).l, spotIn: (it) => sidesWorld(true).l, spotR: (it) => sidesWorld(true).r, spotOut: (it) => sidesWorld(true).r,
      spotB: (it) => { const s = sidesWorld(true); return s.l && s.r; }, spot3: (it) => { const s = sidesWorld(true); return s.l && s.r; },
      spotClear: (it) => { const s = sidesWorld(false); return !s.l && !s.r; },
      wreck: (it) => { const c = G.cars[it.fact.idx]; if (!c) return false; const ds = Track.wrapDelta(c.pj.s, p.pj.s); return Math.hypot(c.vx, c.vz) < 9 && ds > 5 && ds < 420; },
      blue: (it) => { const b = G.cars[it.fact.idx]; if (!b) return false; const ds = Track.wrapDelta(p.pj.s, b.pj.s); return ds > 0 && ds < 45 && (b.dist > p.dist + Track.total * 0.4 || (b.cls || 0) < (p.cls || 0)); },
      pitWin: (it) => p.lapNo >= it.fact.lap - 2 && p.lapNo < it.fact.lap && !p.pit, boxNow: (it) => p.lapNo === it.fact.lap && !p.pit,
      tyreHot: (it) => p.tt > COMP_(p.comp).topt + 9,
      yellow: () => G.race.flag === 'yellow', green: () => G.race.flag !== 'yellow',
      lead: () => p.rank === 1, gain: (it) => it.text.indexOf('P' + p.rank) >= 0, lastLap: () => p.lapNo >= G.race.laps,
      tyres: () => p.tire > 0.7, dmg1: () => p.dmg >= 35, dmg2: () => p.dmg >= 70,
      fuelLow: () => p.fuel / fuelLap() < 3.2, fuelCrit: () => p.fuel / fuelLap() < 1.5,          // consommation réelle du dernier tour complet relevée par le banc
      heat: () => p.heat > 108,
      qGap: (it) => gapTruth(it), gapLap: (it) => gapTruth(it),
      qTyres: (it) => Math.abs(it.fact.w - (p.tire || 0)) < 0.02, qDmg: (it) => Math.abs(it.fact.dmg - (p.dmg || 0)) < 1,
      qWeather: (it) => { const P = Weather.plan, rt = it.fact.rt; const said = it.text; return Weather.rain > 0.08 ? /pleut|raining/.test(said) : P.rainAt > rt ? /(Pluie attendue|Rain expected|Pas de pluie|No rain)/.test(said) : !/(Pluie attendue|Rain expected)/.test(said); },
      qPlan: (it) => { const P = Radio.plan; return !P || !P.laps.length ? it.fact.lap == null : it.fact.lap === P.laps[0]; },
      qMate: (it) => it.fact.idx === -1 ? G.mode !== 'career' : true
    };
    function gapTruth(it) {
      const o = G.order, a = p.rank > 1 ? o[p.rank - 2] : null, b = o[p.rank] || null;
      if ((a ? a.idx : -1) !== it.fact.a) return false;
      const chk = (car, said, front) => { if (!car || car.pit) return true;          // arrêtée aux stands : son temps de passage ne dit plus l'écart
        const g0 = front ? realGap(p, car) : realGap(car, p); if (g0 == null) return true; const g = Math.max(0, g0); rep.gapErr.push(+(said - g).toFixed(2)); return Math.abs(said - g) <= Math.max(0.8, 0.3 * g); };
      return chk(a, it.fact.ga, true) && (!b || b.gone || chk(b, it.fact.gb, false));
    }
    Chatter.audit = (it) => {
      const kk = (it.ch === 'C' ? 'C:' : '') + it.key; rep.keys[kk] = (rep.keys[kk] || 0) + 1;
      if (it.ch === 'R' && !it.ask && (LV[it.key] || 2) > J.chat) rep.levelBad.push(it.key);
      if (it.ch !== 'R') return;
      const f = truth[it.key]; if (!f) { rep.unchecked[it.key] = (rep.unchecked[it.key] || 0) + 1; return; }
      rep.checked++; if (!f(it)) {
        const near = /^spot/.test(it.key) ? G.cars.filter((c) => c !== p && !c.gone && Math.abs(Track.wrapDelta(c.pj.s, p.pj.s)) < 12).map((c) => { const sn = Math.sin(p.th), cs = Math.cos(p.th), rx = c.x - p.x, rz = c.z - p.z; return { ds: +Track.wrapDelta(c.pj.s, p.pj.s).toFixed(1), dl: +(c.pj.lat - p.pj.lat).toFixed(1), fwd: +(rx * sn + rz * cs).toFixed(1), lat: +(rx * cs - rz * sn).toFixed(1), pit: !!c.pit }; }) : undefined;
        rep.bad.push({ t: +Chatter.state.t.toFixed(1), key: it.key, text: it.text, lap: p.lapNo, rank: p.rank, near, v: +Math.hypot(p.vx, p.vz).toFixed(1) });
      }
    };
    if (J.plan) G.stratPlan = { i: 0, n: 1, laps: [3], comps: [1], litres: [] };
    const QS = Radio.QUESTIONS.map((q) => q.k); let qi = 0, victim = null, finT = null, frames = Math.round(J.sec / dt), err = null;
    for (let i = 0; i < frames; i++) {
      try { G.update(dt); } catch (e) { err = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); break; }
      for (const c of G.cars) if (!c.gone) { const k = Math.floor(c.dist / 5), m = pass[c.idx]; if (c._pd != null && c.dist < c._pd - 20) m.clear(); c._pd = c.dist; if (!m.has(k)) m.set(k, now()); }          // départ lancé : la distance repart de zéro au drapeau vert, les passages du tour de lancement ne comptent plus
      const t = Chatter.state ? Chatter.state.t : 0;
      if (p.blueBy) rep.blueF = (rep.blueF || 0) + 1; if (i % 600 === 0) rep.lead = Math.max(rep.lead || 0, (G.order[0].dist - p.dist) / Track.total);
      if (p.lapNo !== fLap) { if (p.lapNo === fLap + 1 && fAt - p.fuel > 0) fUsed = fAt - p.fuel; fLap = p.lapNo; fAt = p.fuel; }
      if (G.race.state === 'green' && i % 900 === 450) { if (Radio.ask(G, QS[qi % QS.length])) rep.asked++; qi++; }
      if (J.wreck && !victim && G.race.state === 'green' && G.time - G.race.greenTime > 40) {          // une voiture devant le joueur s'arrête en piste
        victim = G.cars.filter((c) => c !== p && !c.gone && !c.pit && !c.finished).map((c) => [c, Track.wrapDelta(c.pj.s, p.pj.s)]).filter((x) => x[1] > 450 && x[1] < 900).map((x) => x[0])[0] || null;
        if (victim) victim.ctrl = (c) => { c.thr = 0; c.brk = 1; c.steer = 0; };
      }
      if (p.finished && finT == null) finT = t;
      if (finT != null && t - finT > 12) break;          // arrivée : on laisse passer les messages de fin
    }
    /* chevauchements, d'après le journal de la file et la voix simulée */
    const J2 = Chatter.journal.slice(), openBy = { R: null, C: null }, disp = [];
    for (const e of J2) {
      if (e.ev === 'post') rep.posts++; else if (e.ev === 'drop') rep.drops++;
      else if (e.ev === 'show') { if (openBy[e.ch]) disp.push(e.t + ' ' + e.key); openBy[e.ch] = e; rep.shown++; }
      else if (e.ev === 'end' || e.ev === 'cut') { if (e.ev === 'cut') rep.cuts++; if (openBy[e.ch] && openBy[e.ch].key === e.key) openBy[e.ch] = null; }
    }
    const sp = window.__speech;
    for (const s of Chatter.log) if (I18N.lang === 'en' && /[àâçéèêëîïôûùœ]/i.test(s.slice(2))) rep.missing.push(s);
    rep.spot = Object.keys(rep.keys).filter((k) => /^spot/.test(k)).reduce((a, k) => a + rep.keys[k], 0);
    const cutsByPrio = J2.filter((e) => e.ev === 'cut').map((e) => e.prio);
    return { J, err, rep, disp, speech: { said: sp.log.length, overlap: sp.overlap, cancels: sp.cancels, langs: Array.from(new Set(sp.log.map((x) => x.lang))), sample: sp.log.slice(0, 3).map((x) => x.text) },
      voice: Voice.stat, cutsByPrio, state: G.race.state, lap: p.lapNo, laps: G.race.laps, t: +G.race.t.toFixed(0), victim: victim ? victim.idx : null, lang: I18N.lang,
      journal: J2.filter((e) => e.ev === 'show').map((e) => e.t.toFixed(1) + ' ' + e.ch + ' ' + e.key + ' · ' + e.text) };
  }, J);
  r.errs = o.errs; await o.ctx.close(); return r;
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await L.browser(), all = [];
  let tot = { checked: 0, bad: 0, shown: 0, overlap: 0, disp: 0, said: 0, posts: 0, drops: 0, cuts: 0, asked: 0, spot: 0, keys: {}, unchecked: {} };
  for (const J of JOBS) {
    if (only.length && !only.includes(J.n)) continue;
    const t0 = Date.now(), r = await run(br, J), R = r.rep; all.push(r);
    console.log('\n#' + J.n + ' ' + J.disc + ' · ' + J.tid + ' · ' + (J.lang === 2 ? 'EN' : 'FR') + ' · niveau ' + J.chat + ' — ' + J.note + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)');
    console.log('   état ' + r.state + ', tour ' + r.lap + '/' + r.laps + ', ' + r.t + ' s · affichés ' + R.shown + ' (questions ' + R.asked + ', observateur ' + R.spot + ') · en file ' + R.posts + ', périmés ' + R.drops + ', coupés ' + R.cuts + ' · voix ' + r.speech.said + ' ' + JSON.stringify(r.speech.langs));
    console.log('   clés : ' + JSON.stringify(R.keys));
    if (R.gapErr.length) console.log('   écarts annoncés − réels (s) : ' + R.gapErr.join(' '));
    ok(!r.err && !r.errs.length, '#' + J.n + ' aucune erreur' + (r.err ? ' : ' + r.err : '') + (r.errs.length ? ' : ' + r.errs.slice(0, 2).join(' / ') : ''));
    ok(r.speech.overlap === 0 && r.voice.overlap === 0, '#' + J.n + ' aucune voix par-dessus une autre (' + r.speech.said + ' dites, ' + r.speech.cancels + ' coupées par une priorité 3)');
    ok(r.disp.length === 0, '#' + J.n + ' aucun message affiché par-dessus un autre' + (r.disp.length ? ' : ' + r.disp.slice(0, 3).join(', ') : ''));
    ok(r.cutsByPrio.length === 0 || r.cutsByPrio.every((x) => x < 3), '#' + J.n + ' seule une priorité 3 coupe un message de priorité plus basse');
    ok(R.bad.length === 0, '#' + J.n + ' aucune fausse annonce (' + R.checked + ' vérifiées)' + (R.bad.length ? ' : ' + JSON.stringify(R.bad.slice(0, 4)) : ''));
    ok(R.levelBad.length === 0, '#' + J.n + ' niveau de bavardage respecté' + (R.levelBad.length ? ' : ' + R.levelBad.join(',') : ''));
    if (J.chat === 0) ok(Object.keys(R.keys).every((k) => /^q|^gapLap/.test(k) || !Chatter_isRadio(k, r)), '#' + J.n + ' silencieux : la radio ne dit que les réponses');
    if (J.lang === 2) ok(R.missing.length === 0 && r.speech.langs.every((l) => l === 'en-US'), '#' + J.n + ' anglais : textes traduits, voix en-US' + (R.missing.length ? ' : ' + R.missing.slice(0, 3).join(' / ') : ''));
    else ok(r.speech.langs.every((l) => l === 'fr-FR'), '#' + J.n + ' français : voix fr-FR');
    if (J.slow) ok((R.keys.blue || 0) > 0, '#' + J.n + ' drapeau bleu annoncé (' + (R.keys.blue || 0) + ')');
    if (J.wreck) ok((R.keys.wreck || 0) > 0, '#' + J.n + ' voiture arrêtée devant annoncée (' + (R.keys.wreck || 0) + ', voiture ' + r.victim + ')');
    if (J.plan) ok((R.keys.pitWin || 0) > 0 && (R.keys.boxNow || 0) > 0, '#' + J.n + ' fenêtre d\'arrêt et « box » annoncés');
    if (J.gapEach) ok((R.keys.gapLap || 0) >= 3, '#' + J.n + ' écart annoncé à chaque tour (' + (R.keys.gapLap || 0) + ')');
    if ((J.tid === 'short' || J.tid === 'super') && J.chat > 0) ok(R.spot > 0, '#' + J.n + ' l\'observateur parle (' + R.spot + ' appels)');
    fs.writeFileSync(path.join(out, 'journal-' + J.n + '.txt'), r.journal.join('\n') + '\n');
    for (const k of ['checked', 'shown', 'posts', 'drops', 'cuts', 'asked', 'spot']) tot[k] += R[k];
    tot.bad += R.bad.length; tot.overlap += r.speech.overlap; tot.disp += r.disp.length; tot.said += r.speech.said;
    for (const k in R.keys) tot.keys[k] = (tot.keys[k] || 0) + R.keys[k];
    for (const k in R.unchecked) tot.unchecked[k] = (tot.unchecked[k] || 0) + R.unchecked[k];
  }
  function Chatter_isRadio(k, r) { return r.journal.some((l) => l.split(' ')[1] === 'R' && l.split(' ')[2] === k); }
  console.log('\nTOTAL ' + JSON.stringify(tot));
  fs.writeFileSync(path.join(out, 'radio.json'), JSON.stringify({ tot, runs: all.map((r) => ({ J: r.J, state: r.state, lap: r.lap, rep: Object.assign({}, r.rep, { gapErr: undefined }), speech: r.speech, cuts: r.cutsByPrio.length })) }, null, 1));
  await br.close(); L.close();
  console.log(fails.length ? '\n' + fails.length + ' échec(s)' : '\nTous les contrôles passent');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

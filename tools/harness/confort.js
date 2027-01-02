#!/usr/bin/env node
'use strict';
/* Banc du confort en course (réponses 5 et 8 du questionnaire du 23 décembre) :
   A. caméra : tremblement en vue cockpit à pleine vitesse (presque nul), sur un vibreur (net, mais doux), après un choc (borné) ;
      rien du tout avec « Réduire les mouvements » ; la manette vibre pour de bon sur un vibreur ;
   B. messages : la même course avec « Messages en course » sur Essentiels puis sur Tous ; bien moins de messages, jamais deux fois
      la même information, et ce qui compte (pénalité, dernier tour, panne) passe toujours ;
   C. carrière : interviews rares, toujours passables sans perte ; une conférence de presse sautée ne coûte rien.
   Usage : node tools/harness/confort.js [--mesure] [--skip=A,B,C]     (--mesure : chiffres seuls, sans verdict ; sert avec OVALIA_ROOT sur une ancienne copie) */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x === '--' + k || x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') || '1' : d; };
const M = arg('mesure', ''), skip = arg('skip', '').split(','), fails = [];
const ok = (c, m) => { if (M) return; console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + m); if (!c) fails.push(m); };
const store = (opt) => ({ 'ovalia.save.v3': JSON.stringify({ v: 3, opt: Object.assign({ quality: 1, qv: 4, qualy: 0, tvintro: 0, lang: 1 }, opt || {}), meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) });
const RACES = [['gp', 'road', 5], ['stock', 'short', 7], ['gt', 'vallon', 9]];

async function camera(br, opt, sansVibreur) {
  const o = await L.open(br, 'menu=0&fixedres=1&seed=5', { storage: store(opt), init: L.CLOCK });
  const r = await o.page.evaluate((sans) => {
    const K = window.__horloge; K.start(); const G = NASDES.Game, dt = 1 / 60, cam = G.camera, pad = [];
    navigator.getGamepads = () => [{ vibrationActuator: { playEffect(k, e) { pad.push(e); return Promise.resolve(); } }, connected: true, buttons: [], axes: [0, 0, 0, 0] }];
    G.setMode('quick'); Save.quick.last.field = 6; G.raceDiscId = 'gp'; G.trackOverride = 'road'; G.startRace(5);
    const p = G.player; AI.make(p, G.rng, 0, false); p.ctrl = G.playerCtrl = (c, d) => AI.control(c, d, G);
    const kerb0 = Track.kerbAt, q = new THREE.Quaternion(), pos = new THREE.Vector3(), out = {};
    let i = 0; while (G.race.state !== 'green' && i++ < 3000) G.update(dt);
    /* secousse d'une image à l'autre, dans le repère de la voiture : écart à la moyenne des deux voisines (mm et centièmes de degré) */
    const run = (mode, n, each) => {
      ChaseCam.mode = mode; ChaseCam.snap(); const P = [], A = []; let v = 0;
      for (let k = 0; k < n + 20; k++) {
        if (each) each(k); K.step(dt); G.update(dt); cam.updateMatrixWorld(); const s = Math.sin(p.th), c = Math.cos(p.th);
        if (k < 20) continue; v += Math.hypot(p.vx, p.vz) / n;
        pos.set((cam.position.x - p.x) * c - (cam.position.z - p.z) * s, cam.position.y - p.y, (cam.position.x - p.x) * s + (cam.position.z - p.z) * c); P.push(pos.clone());
        q.setFromEuler(new THREE.Euler(0, -p.th, 0)).multiply(cam.quaternion); A.push(q.clone());
      }
      let a = 0, b = 0, m = 0; for (let k = 1; k < P.length - 1; k++) { const e = P[k - 1].clone().add(P[k + 1]).multiplyScalar(0.5).distanceTo(P[k]) * 1000; a += e * e; m = Math.max(m, e); const d = A[k - 1].clone().slerp(A[k + 1], 0.5).angleTo(A[k]) * 5729.6; b += d * d; }
      return { mm: +Math.sqrt(a / P.length).toFixed(2), max: +m.toFixed(1), deg100: +Math.sqrt(b / P.length).toFixed(2), kmh: Math.round(v * 3.6) };
    };
    const fast = () => { let k = 0; while (Math.hypot(p.vx, p.vz) < 62 && k++ < 3600) G.update(dt); };
    Track.kerbAt = () => false;
    for (const [n, mode] of [['cockpit', 3], ['poursuite', 0]]) {
      fast(); const calm = run(mode, 60);
      fast(); Track.kerbAt = () => !sans; pad.length = 0; const kerb = run(mode, 60); const hap = pad.reduce((s, e) => s + e.duration * Math.max(e.strongMagnitude, e.weakMagnitude), 0) / 1333; Track.kerbAt = () => false;
      fast(); const hit = run(mode, 60, (k) => { if (k === 25) ChaseCam.shake = 1.3; });
      out[n] = { calm, kerb, hit, manette: +hap.toFixed(2) };
    }
    Track.kerbAt = kerb0; K.stop(); return out;
  }, !!sansVibreur);
  r.errs = o.errs.slice(); await o.ctx.close(); return r;
}

async function messages(br, opt, J) {
  const o = await L.open(br, 'menu=0&fixedres=1&seed=5', { storage: store(opt) });
  const r = await o.page.evaluate(([disc, tid, seed]) => {
    const G = NASDES.Game, dt = 1 / 60, log = [], t0 = G.toast, c0 = G.cashPop; const say = (k, x) => log.push(G.race.state + ' ' + k + ' · ' + x);
    G.toast = function (m) { say('message', m); return t0.apply(this, arguments); }; G.cashPop = function (m) { say('argent', m); return c0.apply(this, arguments); };
    G.setMode('quick'); Save.quick.last.field = 20; G.raceDiscId = disc; G.trackOverride = tid; G.startRace(seed); G.race.laps = 4; log.length = 0;
    const p = G.player; AI.make(p, G.rng, 0, false); p.ctrl = G.playerCtrl = (c, d) => AI.control(c, d, G);
    Chatter.audit = (it) => it.mute || say(it.ch === 'R' ? 'radio' : 'commentateur', it.text);
    let ban = null, tv = '', n = 0, t = 0;
    for (; n < 60 * 420; n++) {
      G.update(dt); if (G.flagBanner && G.flagBanner !== ban) { ban = G.flagBanner; say('bandeau', ban.txt); }
      const b = document.getElementById('tvg'), h = b && /\bon\b/.test(b.className) ? b.textContent : ''; if (h !== tv) { tv = h; if (h) say('télé', h); }
      if (p.finished) { if (++t > 300) break; }
    }
    return { log, sec: Math.round(n / 60), fin: !!p.finished };
  }, J);
  r.errs = o.errs.slice(); await o.ctx.close(); return r;
}

(async () => {
  const br = await L.browser(), errs = [];
  if (!skip.includes('A')) {
    const n = await camera(br, {}); errs.push(...n.errs); console.log('caméra ' + JSON.stringify(n));
    const c = await camera(br, { motion: 1 }); errs.push(...c.errs); console.log('mouvements réduits ' + JSON.stringify(c));
    /* le tronçon du vibreur est un virage : la référence est ce même virage sans vibreur, pas la ligne droite */
    const c0 = await camera(br, { motion: 1 }, true); errs.push(...c0.errs);
    ok(n.cockpit.calm.mm < 1.5 && n.cockpit.calm.deg100 < 3, 'cockpit à pleine vitesse : presque immobile');
    ok(n.cockpit.kerb.deg100 > 3 * n.cockpit.calm.deg100 && n.cockpit.kerb.deg100 > 4, 'cockpit : le vibreur se voit');
    ok(n.poursuite.kerb.mm + n.poursuite.kerb.deg100 > 2 * (n.poursuite.calm.mm + n.poursuite.calm.deg100), 'poursuite : le vibreur se voit');
    ok(n.cockpit.kerb.mm < 12 && n.cockpit.hit.max < 60, 'cockpit : ni le vibreur ni un gros choc ne rendent la vue illisible');
    ok(n.cockpit.manette > 0.25, 'manette : le vibreur se sent (réglage léger, celui de départ)');
    ok(c.cockpit.kerb.deg100 < 1.3 * c0.cockpit.kerb.deg100 + 0.5 && c.cockpit.hit.max < 5, '« Réduire les mouvements » : aucune secousse');
  }
  if (!skip.includes('B')) {
    let A = 0, B = 0;
    for (const J of RACES) {
      const [a, b] = await Promise.all([messages(br, {}, J), M ? null : messages(br, { msgs: 1 }, J)]); errs.push(...a.errs); A += a.log.length; if (b) { B += b.log.length; errs.push(...b.errs); }
      console.log('\n' + J.join(' ') + ' : ' + a.log.length + ' messages en ' + a.sec + ' s' + (b ? ' (réglage Tous : ' + b.log.length + ')' : '')); console.log(a.log.map((x) => '   ' + x).join('\n'));
      ok(a.fin && a.log.some((x) => /dernier tour/i.test(x)), J.join(' ') + ' : le dernier tour est annoncé');
    }
    console.log('total ' + A + (M ? '' : ' / ' + B)); ok(A <= 0.45 * B, 'moins de la moitié des messages du réglage « Tous » (' + A + ' contre ' + B + ')');
  }
  if (!skip.includes('C') && !M) {
    const o = await L.open(br, '', { storage: store() });
    const r = await o.page.evaluate(() => {
      const G = NASDES.Game, cr = Object.assign(Save.careers()[0] || {}, {}), out = {}; void cr;
      const mk = () => ({ season: 2, round: 3, seed: 1, heat: 0, reconcile: 0, rep: 50, sat: 60, fans: 100, interviews: 0, totals: { wins: 3 } });
      const count = (o) => { Save.opt.press = o; let n = 0; const c = mk(); for (let i = 0; i < 40; i++) { c.round = i % 10; c.season = 2 + Math.floor(i / 10); if (Career2.wantsInterview(c, { rank: i % 7 + 1, out: i % 9 === 8, rivalClose: i % 5 === 4 })) n++; } return n; };
      out.n = [0, 1, 2].map(count);
      Save.opt.press = 1; const c = mk(); G.career = c; G.showInterview({ rank: 1 }, () => { out.done = true; }); const cartes = () => [...document.querySelectorAll('#hscene.on [data-hc]')], tour = (n, f) => new Promise((ok) => { const k = () => (f() || n-- < 0 ? ok() : setTimeout(k, 100)); k(); });
      return (async () => {          // l'interview est une scène (js/15zq-histoire.js) : passer jusqu'au choix, puis la quatrième réponse
        await tour(80, () => { if (!cartes().length) { const p = document.querySelector('#hscene.on .hspass'); if (p) p.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); } return cartes().length === 4; });
        const b = cartes()[3]; out.btn = !!b; if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); await tour(80, () => out.done);
        out.same = c.rep === 50 && c.sat === 60 && c.interviews === 0; out.closed = !G.storyOpen; return out; })();
    });
    console.log('\ninterviews en 40 courses (jamais, grands moments, souvent) : ' + r.n.join(', '));
    ok(r.n[0] === 0 && r.n[1] > 0 && r.n[1] <= 12 && r.n[2] > r.n[1], 'interviews : aucune, trois au plus par saison de dix manches, ou fréquentes selon le réglage');
    ok(r.btn && r.done && r.same && r.closed, 'interview : « Passer » la ferme sans rien coûter'); errs.push(...o.errs); await o.ctx.close();
  }
  ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 3).join(' / ') : ''));
  await br.close(); L.close(); if (fails.length) { console.log('\n' + fails.length + ' ÉCHEC(S)'); process.exit(1); }
})();

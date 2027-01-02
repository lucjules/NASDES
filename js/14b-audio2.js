'use strict';
/* =====================================================================
   8c. SON, SUITE : effets riches, radio d'équipe et commentateurs (la musique est dans 14d-musique.js)
   Tout est procédural (WebAudio) ; la voix utilise SpeechSynthesis quand le navigateur en propose une (sinon : texte seul).
   Les fonctions d'effets/de musique prennent (ctx, dest, …) : elles marchent aussi sur un OfflineAudioContext (tests).
   ===================================================================== */

/* ---------- bruit blanc partagé par contexte ---------- */
const _noiseBuf = new WeakMap();
function noiseOf(ctx) {
  let b = _noiseBuf.get(ctx);
  if (!b) { const n = ctx.sampleRate | 0, d = (b = ctx.createBuffer(1, n, ctx.sampleRate)).getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; _noiseBuf.set(ctx, b); }
  return b;
}
const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

/* ---------- briques de synthèse ---------- */
const Synth = {
  /* note : oscillateur → passe-bas → enveloppe */
  note(ctx, dest, t, freq, dur, type, vol, lp, att) {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); att = att || 0.008;
    o.type = type; o.frequency.setValueAtTime(freq, t); f.type = 'lowpass'; f.frequency.value = lp || 2400;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.03);
  },
  burst(ctx, dest, t, dur, type, freq, q, vol, pan) {                   // salve de bruit filtré
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseOf(ctx);
    f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(0.012, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g);
    if (pan != null && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(dest); } else g.connect(dest);
    s.start(t, Math.random() * 0.5, dur + 0.05); return f;
  },
  kick(ctx, dest, t, v) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28); o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.3); },
  snare(ctx, dest, t, v) { Synth.burst(ctx, dest, t, 0.16, 'bandpass', 1900, 0.9, v); Synth.note(ctx, dest, t, 190, 0.1, 'triangle', v * 0.7, 900); },
  hat(ctx, dest, t, v) { Synth.burst(ctx, dest, t, 0.045, 'highpass', 7000, 0.7, v); },
  pad(ctx, dest, t, freqs, dur, vol) {                                  // nappe douce : deux dents de scie désaccordées par note
    for (const fq of freqs) for (const dt of [-6, 6]) {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = fq; o.detune.value = dt; f.type = 'lowpass'; f.frequency.value = 750;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.5); g.gain.setValueAtTime(vol, t + dur - 0.5); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.2);
      o.connect(f); f.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.25);
    }
  }
};

/* ---------- effets sonores ponctuels (utilisables hors ligne) ---------- */
const FxSound = {
  whoosh(ctx, dest, t, power, pan) {                                    // voiture qui double : souffle qui monte puis retombe, placé à gauche / à droite
    const f = Synth.burst(ctx, dest, t, 0.42, 'bandpass', 600, 1.2, 0.55 * power, pan); f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(2300, t + 0.2); f.frequency.exponentialRampToValueAtTime(900, t + 0.42);
  },
  crunch(ctx, dest, t, power) {                                         // tôle froissée : claquement métallique + grondement
    Synth.burst(ctx, dest, t, 0.32, 'bandpass', 2300, 3, 0.7 * power); Synth.burst(ctx, dest, t, 0.5, 'lowpass', 380, 0.8, 0.8 * power);
    Synth.note(ctx, dest, t, 187, 0.16, 'square', 0.16 * power, 1500); Synth.note(ctx, dest, t + 0.03, 263, 0.12, 'square', 0.1 * power, 1500);
  },
  gun(ctx, dest, t) { for (let i = 0; i < 5; i++) Synth.burst(ctx, dest, t + i * 0.1, 0.055, 'bandpass', 3100, 5, 0.6); },       // clé à choc pendant l'arrêt aux stands
  cheer(ctx, dest, t) {                                                 // la foule explose
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseOf(ctx); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.6;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4); s.loop = true; s.connect(f); f.connect(g); g.connect(dest); s.start(t, 0, 2.5);
  },
  airhorn(ctx, dest, t, v, pan) {          // corne de supporter : deux notes voisines qui battent
    const g = ctx.createGain(), f = ctx.createBiquadFilter(), D = 0.35 + Math.random() * 0.6; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.7; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.04); g.gain.setValueAtTime(v, t + D); g.gain.linearRampToValueAtTime(0.0001, t + D + 0.08);
    for (const h of [373, 466]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(h * 0.96, t); o.frequency.linearRampToValueAtTime(h, t + 0.06); o.connect(f); o.start(t); o.stop(t + D + 0.1); }
    f.connect(g); if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp(pan || 0, -1, 1); g.connect(p); p.connect(dest); } else g.connect(dest);
  },
  radioClick(ctx, dest, t) { Synth.burst(ctx, dest, t, 0.14, 'bandpass', 1800, 1.6, 0.18); Synth.note(ctx, dest, t + 0.02, 1320, 0.07, 'sine', 0.1, 4000); Synth.note(ctx, dest, t + 0.09, 990, 0.06, 'sine', 0.07, 4000); }
};

/* ---------- le vent (docs/SON.md, « Le vent ») ----------
   Avant : un seul souffle, deux volumes (dedans, dehors), et rien en qualifications. Maintenant il dépend de la place de l'oreille, de la voiture
   (fermée ou non) et de la vitesse de l'air : celle de la voiture, plus le vent de face, moins l'abri de la voiture de devant */
const Vent = (() => {
  /* par vue (numéros de ChaseCam.modes) : souffle, grondement, sifflement, puis l'aigu qui passe encore (Hz) */
  const VUES = [[0.5, 0.32, 0.12, 4200], [0.38, 0.22, 0.06, 3200], [0.85, 0.7, 0.45, 8000], null, [1.2, 0.85, 0.85, 12000], [1, 0.95, 0.6, 9500], [1, 1, 0.7, 9500]];
  const CASQUE = [0.72, 1.1, 0.3, 3400], FERME = [0.42, 0.5, 0.1, 750];          // cockpit ouvert : le vent bat sur le casque ; voiture fermée : étouffé, il reste un souffle sourd
  const place = (mode, car) => (mode === 3 ? (Cockpit.closed(car) ? FERME : CASQUE) : VUES[mode] || VUES[0]);
  /* vitesse de l'air sur la voiture (m/s) et force du bruit, de 0 à 1 (1 : 306 km/h sans vent) */
  const air = (car) => Math.hypot(car.vx - Weather.windX, car.vz - Weather.windZ) * (1 - 0.35 * clamp(car.draft || 0, 0, 1));
  const force = (a) => Math.pow(clamp(a / 85, 0, 1.3), 1.8);
  function voix(ctx, dest) {
    const g = (v, to) => Moteurs.gain(ctx, v, to), N = noiseOf(ctx), J = Moteurs.jitter(ctx), src = [], son = (buf, k) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = k; s.start(0, Math.random() * 0.9); src.push([s, k]); return s; };
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(), out = g(0, pan), coupe = Moteurs.biq(ctx, 'lowpass', 8000, 0.4); pan.connect(dest); coupe.connect(out);
    /* trois couches ; chacune respire à son rythme : le vent n'est jamais un bruit égal */
    const couche = (type, f, q, vit, soufle, prof) => { const s = son(N, vit), b = Moteurs.biq(ctx, type, f, q), r = g(1, null), v = g(0, coupe); s.connect(b); b.connect(r); r.connect(v); const m = g(prof, null); son(J, soufle).connect(m); m.connect(r.gain); return { b, v }; };
    const S = couche('bandpass', 700, 0.4, 0.83, 0.08, 0.28), G = couche('lowpass', 120, 0.7, 0.31, 0.19, 0.55), A = couche('highpass', 4200, 0.6, 1.07, 0.05, 0.35);          // 2 à 8 rafales par seconde
    return {
      /* p : place ; a : vitesse de l'air ; vol : réglage ; cote : -1 à 1 ; ton : ralenti ; tc : douceur */
      run(p, a, vol, cote, ton, tc) {
        const t = ctx.currentTime, k = force(a), set = (n, v) => n.setTargetAtTime(v, t, tc); set(out.gain, vol); set(coupe.frequency, p[3] * ton);
        set(S.v.gain, 0.23 * p[0] * k); set(S.b.frequency, (330 + a * 9) * ton); set(G.v.gain, 1.3 * p[1] * k); set(G.b.frequency, (70 + a * 1.4) * ton); set(A.v.gain, 0.038 * p[2] * k * clamp(a / 60, 0, 1.2)); set(A.b.frequency, (3000 + a * 28) * ton);
        for (const [s, r] of src) s.playbackRate.setTargetAtTime(r * ton, t, 0.1); if (pan.pan) pan.pan.setTargetAtTime(cote, t, 0.25);
      },
      quiet(tc) { out.gain.setTargetAtTime(0, ctx.currentTime, tc); }
    };
  }
  /* le vent arrive un peu plus d'un côté quand il souffle de travers ou que la voiture glisse */
  const cote = (car) => { const x = car.vx - Weather.windX, z = car.vz - Weather.windZ; return Miroir.s * clamp(-(x * Math.cos(car.th) - z * Math.sin(car.th)) / Math.max(12, Math.hypot(x, z)) * 0.9, -0.4, 0.4); };
  return { VUES, CASQUE, FERME, place, air, force, voix, cote };
})();
Object.assign(I18N.en, { 'Bruit du vent': 'Wind noise', 'Selon la vue, la voiture et la vitesse': 'Depends on the view, the car and the speed' });

/* ---------- sons continus : vent, pluie, foule, doublures ----------
   audit 8 (lot H) : la couche « gargouillis de V8 » qui s'ajoutait à toutes les catégories, même l'électrique, est partie (14c-moteurs.js) */
const Sfx = (() => {
  let A = null, wind = null, crowd = null, rain = null, hornT = 12, swell = 0, pitStage = '', vue = -1;
  const side = new Map(); let nWh = 0, whT = 0; const stat = { whoosh: 0, crunch: 0, gun: 0, cheer: 0, click: 0, vent: 0 };
  function init() {
    A = Sound.api(); if (!A) return false;
    const { ctx } = A, master = A.fx;
    const mk = (type, f, q) => { const s = ctx.createBufferSource(); s.buffer = noiseOf(ctx); s.loop = true; const ff = ctx.createBiquadFilter(); ff.type = type; ff.frequency.value = f; ff.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(ff); ff.connect(g); g.connect(master); s.start(); return { f: ff, g }; };
    wind = Vent.voix(ctx, master); crowd = mk('bandpass', 520, 0.8); rain = mk('highpass', 3200, 0.6);
    return true;
  }
  /* proximité du public (0 à 1) à l'abscisse s : tribunes de Track.stands, selon leur nombre de rangs, qui s'estompe sur 70 m */
  function crowdNear(s) {
    let b = 0; for (const z of Track.stands || []) { const L = z[1] - z[0], u = Track.wrap(s - z[0]), d = u <= L ? 0 : Math.min(u - L, Track.total - u); b = Math.max(b, Math.min(1, z[2] / 9) * Math.exp(-d / 70)); } return b;
  }
  const at = (n, v, tc) => n.setTargetAtTime(v, A.ctx.currentTime, tc);
  function update(G, dt) {
    if (!A && !init()) return;
    if (!Sound.live()) return;
    const p = G.player, R = G.race, run = R.state === 'green' || R.state === 'finished', v = Math.hypot(p.vx, p.vz), cock = ChaseCam.mode >= 2;
    if (run || R.state === 'qualy') { const m = ChaseCam.mode; wind.run(Vent.place(m, p), Vent.air(p), volOf(G.profile.opt.vvent), Vent.cote(p), 1, m === vue ? 0.16 : 0.05); vue = m; stat.vent = Vent.air(p); } else { wind.quiet(0.2); stat.vent = 0; }
    at(rain.g.gain, Weather.rain * (cock ? 0.09 : 0.055) * (Ambiances.neige ? 0.15 : 1) * (1 - 0.5 * (Game._tunIn || 0)) + Weather.verre * 0.1, 0.4);          // sous un toit elle s'éloigne ; sur une verrière elle tambourine (05sd-serre-hangar.js)
    swell *= Math.exp(-dt / 2.4);
    /* audit 8 (lot H) : le public est dans les tribunes : il s'entend quand on passe devant, plus fort devant les grandes (avant : le même murmure partout) */
    const cr = R.state === 'menu' || !p.pj ? 0 : crowdNear(p.pj.s); at(crowd.g.gain, R.state === 'menu' ? 0 : 0.006 + cr * (0.045 + 0.02 * (p.rank <= 3 ? 1 : 0)) + swell * (0.05 + 0.06 * cr), 0.35);
    hornT -= dt * cr; if (hornT <= 0) { hornT = 9 + Math.random() * 16; if (run && !Weather.rain) { stat.horn = (stat.horn || 0) + 1; FxSound.airhorn(A.ctx, A.fx, A.ctx.currentTime, 0.05 + 0.04 * Math.random(), Math.random() * 1.4 - 0.7); } }
    // voitures qui doublent : souffle placé à gauche / à droite quand l'écart longitudinal change de signe tout près
    whT -= dt; if (whT <= 0) { whT = 1; nWh = 0; }
    if (run) {
      const sn = Math.sin(p.th), cs = Math.cos(p.th);
      for (const c of G.cars) {
        if (c === p || c.gone) continue;
        const rx = c.x - p.x, rz = c.z - p.z, fwd = rx * sn + rz * cs, lat = rx * cs - rz * sn;
        if (Math.abs(fwd) > 30 || Math.abs(lat) > 14) { side.delete(c.idx); continue; }
        const sg = fwd > 0 ? 1 : -1, pv = side.get(c.idx); side.set(c.idx, sg);
        if (pv && pv !== sg && nWh < 3) { const rel = Math.abs(Math.hypot(c.vx, c.vz) - v); if (rel > 4) { nWh++; stat.whoosh++; FxSound.whoosh(A.ctx, A.fx, A.ctx.currentTime, clamp(rel / 30, 0.25, 1), -Miroir.s * clamp(lat / 8, -1, 1)); } }
      }
    }
    const st = p.pit ? p.pit.stage : '';
    if (st !== pitStage) { if (st === 'service') stat.gun++, FxSound.gun(A.ctx, A.fx, A.ctx.currentTime); pitStage = st; }
  }
  const crunch = (vn) => { if (A && Sound.live()) stat.crunch++, FxSound.crunch(A.ctx, A.fx, A.ctx.currentTime, clamp(vn / 20, 0.2, 1)); };
  const cheer = () => { if (A && Sound.live()) { stat.cheer++; FxSound.cheer(A.ctx, A.fx, A.ctx.currentTime); swell = 1; } };
  /* le public réagit (js/06d-public.js) : le murmure des tribunes enfle, sans nouveau son */
  const gronde = (k) => { swell = Math.max(swell, clamp(k, 0, 1)); };
  const click = () => { if (A && Sound.live()) stat.click++, FxSound.radioClick(A.ctx, A.fx, A.ctx.currentTime); };
  /* R3 · souffle de radio pendant qu'une voix de l'équipe parle : bruit filtré dans la bande d'un talkie (la voix de synthèse du navigateur
     ne passe pas par le WebAudio et ne peut donc pas être filtrée elle-même ; le souffle et les deux déclics donnent l'effet « radio ») */
  let airN = null;
  function air(on) {
    if (!A) return; const ctx = A.ctx;
    if (!airN) { const s = ctx.createBufferSource(); s.buffer = noiseOf(ctx); s.loop = true; const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), g = ctx.createGain(); hp.type = 'highpass'; hp.frequency.value = 900; lp.type = 'lowpass'; lp.frequency.value = 3200; g.gain.value = 0; s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(A.fx); s.start(); airN = g; }
    airN.gain.setTargetAtTime(on && Sound.live() ? 0.022 : 0, ctx.currentTime, on ? 0.03 : 0.08); stat.air = (stat.air || 0) + (on ? 1 : 0);
  }
  /* replay : la pluie de la fin de course se tait, il reste le public ; le vent s'entend quand la caméra est embarquée sur la voiture */
  const replay = (G, car, play, rate) => {
    if (!A || !Sound.live()) return; at(crowd.g.gain, 0.022, 0.4); const c = G && G.camera.position, bord = play && car && Math.hypot(c.x - car.x, c.y - (car.y || 0) - 1, c.z - car.z) < 3.5;
    if (bord) wind.run(Vent.VUES[5], Vent.air(car), volOf(G.profile.opt.vvent), Vent.cote(car), clamp(Math.sqrt(rate || 1), 0.32, 2), 0.08); else wind.quiet(0.08); stat.vent = bord ? Vent.air(car) : 0;
  };
  return { update, crowdNear, replay, crunch, cheer, gronde, click, air, stat, reset() { side.clear(); swell = 0; pitStage = ''; } };
})();

/* ---------- parole : SpeechSynthesis si disponible (repli : texte seul) ---------- */
const Voice = (() => {
  const ok = typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
  let voices = [];
  const load = () => { try { voices = speechSynthesis.getVoices() || []; } catch (e) { voices = []; } return voices.length; };
  if (ok) { load(); try { speechSynthesis.addEventListener('voiceschanged', load); } catch (e) {} }
  const LANG = { fr: 'fr-FR', en: 'en-US' };
  const score = (v) => (/natural|neural|online|premium|enhanced|wavenet|siri/i.test(v.name) ? 6 : 0) + (/google|microsoft|apple|amélie|thomas|audrey/i.test(v.name) ? 2 : 0) - (/espeak|compact|robot/i.test(v.name) ? 8 : 0) + (v.localService === false ? 1 : 0);
  function pick(lang, who) { const l = voices.filter((v) => v.lang && v.lang.toLowerCase().indexOf(lang.slice(0, 2)) === 0).sort((a, b) => score(b) - score(a)); return l.length ? l[Math.min(who, l.length - 1) % l.length] : null; }
  const vol = () => { const o = Game.profile ? Game.profile.opt : {}; return volOf(o.vvoice); };
  const stat = { said: 0, cut: 0, overlap: 0 };          // R3 : « overlap » = une voix lancée alors qu'une autre parlait encore (doit rester à 0)
  return {
    get ok() { return ok && (voices.length > 0 || load() > 0); }, reload: load, stat,
    /* une voix peut-elle parler maintenant (navigateur, voix installée, volume) ? */
    can(say) { return Voix.ready ? vol() > 0 && Voix.can(say) : ok && (voices.length > 0 || load() > 0) && Sound.volume > 0 && vol() > 0; },
    busy() { if (Voix.busy()) return true; try { return ok && (speechSynthesis.speaking || speechSynthesis.pending); } catch (e) { return false; } },
    cancel() { Voix.cancel(); if (ok) { try { if (speechSynthesis.speaking) stat.cut++; speechSynthesis.cancel(); } catch (e) {} } },
    /* R3 : la file d'attente (Chatter) ne lance une voix que si la précédente est finie ; force = couper la voix en cours d'abord */
    /* say : les phrases enregistrées de ce message (Dire, 14d-voix.js). Une fois les voix chargées, la voix du navigateur ne sert plus :
       deux timbres différents dans la même course s'entendraient tout de suite */
    say(text, who, pitch, rate, force, say) {
      if (!this.can(say)) return false;
      try {
        if (this.busy()) { if (!force) return false; this.cancel(); }
        if (this.busy()) stat.overlap++;
        if (Voix.ready) { const o = Game.profile.opt; if (!Voix.say(say, vol(), [0.94, 1, 1.07][o.vrate == null ? 1 : o.vrate])) return false; stat.said++; return true; }
        const lg = LANG[I18N.lang] || 'fr-FR', u = new SpeechSynthesisUtterance(text), v = pick(lg, who), o = Game.profile ? Game.profile.opt : {}, rk = [0.88, 1, 1.12][o.vrate == null ? 1 : o.vrate];
        u.lang = lg; if (v) u.voice = v; u.pitch = pitch || 1; u.rate = (rate || 1) * rk; u.volume = clamp(Sound.volume * 1.1 * vol(), 0.05, 1);
        speechSynthesis.speak(u); stat.said++; return true;
      } catch (e) { return false; }
    }
  };
})();

/* ---------- radio d'équipe et commentateurs : messages selon l'état de la course ---------- */
const Chatter = (() => {
  /* un message = un texte français (clé de traduction) ; plusieurs variantes possibles */
  const RADIO = {
    start: ['Allez, on se concentre. Reste propre au premier virage.', 'Tout est prêt de notre côté. Bonne course à toi.'], go: ['C\'est parti ! Garde ton couloir.', 'Allez, allez, allez ! Reste lucide.'],
    spotL: ['Voiture à gauche !'], spotR: ['Voiture à droite !'], spotB: ['Voitures des deux côtés, reste droit !'],
    spotIn: ['À l\'intérieur !', 'Voiture en bas !'], spotOut: ['À l\'extérieur !', 'Voiture en haut !'], spot3: ['Trois de front, tu es au milieu !'], spotClear: ['Dégagé !', 'C\'est libre.'],          // lot 8 : spotter de l'ovale
    yellow: ['Drapeau jaune. Ralentis et reste en file.', 'Drapeau jaune, drapeau jaune. Doucement.'], green: ['Drapeau vert, on repart !', 'C\'est vert, vas-y !'],
    fuelLow: ['Carburant : {n} tours restants. Pense aux stands.'], fuelSave: ['Carburant : {n} tours, et il en reste {m}. Lève le pied avant les freinages.'], battSave: ['Batterie juste pour finir. Lève le pied avant les freinages.'], battOut: ['Batterie vide. Freine fort pour la recharger un peu.'], fuelCrit: ['Réservoir presque vide ! Rentre aux stands maintenant !'],
    tyres: ['Les pneus sont usés ({n} %). Un arrêt serait bien.'], rain: ['La pluie arrive. Prudence dans les virages !'], rainHard: ['Piste très glissante. Reste fluide, pas de geste brusque.'], dry: ['La piste sèche. Tu peux attaquer à nouveau.'],
    lastLap: ['Dernier tour ! Donne tout.', 'Dernier tour. Reste concentré jusqu\'à la ligne.'], fastLap: ['Meilleur tour de la course : {t}. Superbe.', 'Tour le plus rapide en piste, {t}. Continue.'], lead: ['Tu prends la tête ! Garde le rythme.', 'Tu es en tête. Tout va bien, continue comme ça.'], gain: ['Joli dépassement, tu es P{n}.', 'P{n} ! Continue comme ça.'],          // fastLap : audit 8, lot D
    dmg1: ['Voiture abîmée ({n} %). Ménage-la.'], dmg2: ['Gros dégâts ! Évite tout contact maintenant.'], finPen: ['Arrivée P{n}, mais avec {s} secondes de pénalité. Le classement va encore bouger.'], elim: ['Tu es éliminé. On fera mieux à la prochaine.'], joker: ['Il te reste le tour joker à faire. Prends le couloir intérieur avant l\'arrivée.'], crash: ['Ça va ? Réponds si tu m\'entends !'],
    pitIn: ['Entre aux stands, on t\'attend.'], pitOut: ['Bon arrêt. Sors proprement, attention au trafic.', 'C\'est bon, vas-y ! Pneus froids, doucement au premier virage.'],
    win: ['Victoire ! Magnifique, bravo à toute l\'équipe !', 'Oui ! Tu as gagné ! Quelle course !'], podium: ['Podium ! Superbe course.', 'C\'est un podium ! Très beau travail.'], fin: ['Course terminée, P{n}. On analysera ça.'], out: ['Course terminée pour toi. On fera mieux la prochaine fois.'],
    rival: ['Ton rival {n} est juste {d} toi.'],
    mateBy: ['{n}, ton coéquipier, vient de te passer. Reprends-lui la place !', 'Ton coéquipier {n} est passé devant. L\'écurie regarde le duel.'], mateGone: ['Tu passes {n}, ton coéquipier. Bien joué !', 'Devant {n} ! Le duel interne est pour toi pour l\'instant.'],          // audit 8 (lot A3)
    stage: ['Fin de la manche {n} : P{r}, +{p} points.'], penalty: ['Pénalité ! Passe par les stands dans les 3 tours.'], penSG: ['Stop-and-go ! Rentre dans les 3 tours : 10 secondes à l\'arrêt, sans intervention.'], penFin: ['{s} secondes de pénalité, ajoutées à ton temps à l\'arrivée.'], penSec: ['Pénalité de {s} secondes. On la purge au prochain arrêt, sinon elle s\'ajoute à ton temps.', '{s} secondes de pénalité. Garde de la marge sur celui de derrière.'], warn: ['Attention : la direction de course t\'a à l\'œil après ce contact.'],
    flat: ['Crevaison ! Rentre aux stands, doucement.'], heat: ['Le moteur chauffe ({n} °C) : sors de l\'aspiration pour le refroidir.'], engine: ['Le moteur a lâché… c\'est fini pour aujourd\'hui.'], flip: ['Tu as fait un tonneau ! Tu m\'entends ?'], parts: ['Tu as perdu une pièce : la voiture va manquer d\'appui.']
  };
  const CAST = {
    start: ['Les voitures sont sur la grille, le départ est imminent !', 'Tout le monde est en place. On retient son souffle !'], night: ['Course de nuit ce soir, l\'ambiance est incroyable sous les projecteurs.'], go: ['Feu vert ! C\'est parti pour {n} tours !'],
    lead: ['{a} prend la tête de la course !', 'Changement de leader : {a} passe devant.'], crash: ['Gros accrochage pour {a} ! Ça risque de faire un drapeau jaune.'],
    yellow: ['Drapeau jaune, la course est neutralisée.'], green: ['Drapeau vert, et la course repart !'], rain: ['Les premières gouttes tombent sur le circuit !'], rainHard: ['La pluie redouble, les pilotes vont souffrir.'], dry: ['La piste sèche peu à peu, les pilotes retrouvent de l\'adhérence.'],
    lastLap: ['C\'est le dernier tour ! {a} mène devant {b}.'], lastLapMe: ['C\'est le dernier tour ! Tu es toujours en tête !'], lastLapB: ['C\'est le dernier tour ! {a} mène, et tu es juste derrière.'],          // Me, B : quand il s'agit du joueur (avant : « Toi mène devant Tanaka »)
    half: ['Mi-course. {a} est toujours devant, mais rien n\'est joué.'], halfMe: ['Mi-course. Tu es toujours devant, mais rien n\'est joué.'], goElim: ['Feu vert ! Le dernier sera éliminé, encore et encore, jusqu\'au vainqueur !'],
    stage: ['{a} remporte la manche {n} !'], stageMe: ['Cette manche est pour toi !'], winMe: ['Oui ! Victoire ! Une course magnifique !'], pod: ['Et un podium mérité, après une superbe course.'],
    flip: ['{a} part en tonneau ! Quel accident !'], engine: ['Casse moteur pour {a} : abandon.'],
    win: ['{a} remporte la course !'], win2: ['Quelle performance. {b} termine deuxième.']
  };
  /* ce que les commentateurs ne disent pas dans un sport où ce n'est pas vrai (docs/CONCEPTION.md, lot 2) : au derby, ni tours, ni leader, ni drapeau
     jaune pour un choc ; en drift, la tête se joue aux points, pas à la position en piste */
  const CAST_NOT = { derby: new Set(['lead', 'half', 'halfMe', 'lastLap', 'lastLapMe', 'lastLapB', 'crash', 'yellow', 'green', 'stage', 'stageMe', 'win2']), drift: new Set(['lead', 'half', 'halfMe', 'lastLap', 'lastLapMe', 'lastLapB', 'crash', 'stage', 'stageMe']) };
  const CAST_OWN = { derby: { go: ['Feu vert ! Le dernier qui roule gagne !'], win: ['Fin du derby ! {a} a la voiture la moins abîmée.'] } };
  const NAMES = ['Marc', 'Julie'];
  /* R3 · niveau de bavardage (option « chat » : 0 silencieux · 1 essentiel · 2 complet). Un message de niveau 2 ne passe qu'en « complet » ;
     en « silencieux », seules les réponses à tes questions (MFD, page Radio) passent. Clés absentes : niveau 2. */
  const LEVEL = { go: 1, yellow: 1, green: 1, fuelLow: 1, fuelSave: 1, battSave: 1, battOut: 1, fuelCrit: 1, lastLap: 1, dmg2: 1, crash: 1, penalty: 1, penSec: 1, penSG: 1, penFin: 1, warn: 1, flat: 1, engine: 1, flip: 1, win: 1, podium: 1, fin: 1, out: 1, finPen: 1, elim: 1, joker: 1, goElim: 1, lastLapMe: 1, lastLapB: 1,
    spotL: 1, spotR: 1, spotB: 1, spotIn: 1, spotOut: 1, spot3: 1, spotClear: 1, wreck: 1, blue: 1, pitWin: 1, boxNow: 1, tyreHot: 1 };
  /* radio à sens unique (sprint cars, midgets) : ce que dit la direction de course, rien d'autre */
  const ONEWAY = new Set(['yellow', 'green', 'lastLap', 'wreck', 'blue', 'warn', 'penalty', 'penSG', 'penSec', 'penFin']);
  /* « Messages en course : Essentiels » : de la radio, seulement ce qui ne se lit pas déjà dans un bandeau, un message ou un indicateur de l'écran
     (les drapeaux, les pénalités, les voitures à côté sur un circuit routier y sont) ; l'observateur ne parle que sur les ovales, comme en vrai.
     Les commentateurs racontent les grands moments à la voix seule (V), sans encadré ; à l'écran, rien d'eux sauf un tonneau. Les réponses à tes questions passent toujours */
  const ESS = { V: ['go', 'goElim', 'lead', 'lastLap', 'lastLapMe', 'lastLapB', 'flip', 'win', 'winMe', 'win2', 'pod'], R: ['elim', 'joker', 'fuelLow', 'fuelSave', 'battSave', 'battOut', 'fuelCrit', 'lastLap', 'dmg2', 'heat', 'rain', 'wreck', 'spotIn', 'spotOut', 'spot3', 'pitWin', 'boxNow', 'tyreHot', 'tyreGone'], C: ['flip'] };
  /* R3 · file d'attente : une seule voix à la fois, un seul message par encadré (radio, commentateurs).
     post() met en file ; pump() (chaque image) affiche le suivant quand l'encadré et la voix sont libres.
     Priorité 3 : passe devant et coupe un message de priorité plus basse ; 2 : attend son tour ; 1 : bavardage, abandonné si la radio a parlé il y a moins de 12 s.
     Chaque message a une durée de validité (ttl) et peut avoir une condition (still) revérifiée au moment de le dire : un message périmé n'est jamais dit. */
  let S = null, radioEl = null, castEl = null; const LOG = [], JOURNAL = [], Q = [], cur = { R: null, C: null }; let voiced = null, audit = null;
  const last = { R: -99, C: -99 };
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const opt = () => Game.profile.opt;
  const chanOpt = (ch) => (ch === 'R' ? opt().radio : opt().cast) | 0;
  const level = () => { const l = opt().chat; return l == null ? 2 : l; };
  const elOf = (ch) => (ch === 'R' ? radioEl || (radioEl = $('radio')) : castEl || (castEl = $('cast')));
  function jlog(ev, it) { JOURNAL.push({ t: +S.t.toFixed(2), ev, ch: it.ch, key: it.key, prio: it.prio, text: it.text }); if (JOURNAL.length > 4000) JOURNAL.shift(); }
  function post(ch, key, par, prio, o) {
    o = o || {}; if (!S || !chanOpt(ch)) return true; prio = prio || 1;
    const sp = Game.curDisc ? Game.curDisc.id : '', id = ch === 'R' ? sp : ''; if (ch === 'C' && CAST_NOT[sp] && CAST_NOT[sp].has(key)) return true;
    if (ch === 'R') { const E = Rules.era(Game); if ((E && !E.radio) || (Game.qm && Game.qm.old)) { if (o.ask) Game.toast(T('Pas de radio à cette époque : regarde le panneau sur la ligne'), 2000); return true; } }
    if (RADIO_NONE.has(id) || (RADIO_ONEWAY.has(id) && !ONEWAY.has(key))) return true;          // la vraie série n'a pas de radio, ou seulement celle de la direction de course
    if (ch === 'R' && !o.ask && (LEVEL[key] || 2) > level()) return true;                       // coupé par le niveau de bavardage : considéré comme traité
    let mute = false;          // voix seule, sans encadré
    if (!opt().msgs && !o.ask && !o.keep && !ESS[ch].includes(key)) {
      if (ch !== 'C' || !ESS.V.includes(key) || opt().cast !== 2 || !Voix.ready) return true;
      if (key === 'lead' && S.t - S.leadV < 60) return true; if (key === 'lead') S.leadV = S.t; mute = true;
    }
    if (prio < 3 && !o.wait && S.t - last[ch] < (ch === 'C' ? 9 : prio === 1 ? 12 : 0)) return false;      // bavardage trop rapproché : l'appelant réessaiera
    if (!o.ask && (Q.some((q) => q.ch === ch && q.key === key) || (cur[ch] && cur[ch].key === key && S.t - cur[ch].t0 < 3))) return true;   // déjà en file ou à l'instant
    const tab = ch === 'R' ? RADIO : CAST_OWN[sp] && CAST_OWN[sp][key] ? CAST_OWN[sp] : CAST, tpl = pick(tab[key] || [key]), text = o.text || T(tpl, par);
    const it = { ch, key, text, prio, born: S.t, ttl: o.ttl || (prio >= 3 ? 6 : 14), still: o.still || null, who: o.who | 0, pitch: o.pitch || 1, rate: o.rate || 1.02, ask: !!o.ask, fact: o.fact || null, onShow: o.onShow || null, make: o.make || null, say: o.say || Dire.of(ch, key, tpl, par), mute };
    Q.push(it); Q.sort((a, b) => b.prio - a.prio || (a.ch === b.ch ? 0 : a.ch === 'R' ? -1 : 1) || a.born - b.born);
    while (Q.length > 6) jlog('drop', Q.pop());
    jlog('post', it); pump(); return true;
  }
  function end(ch, how) {
    const it = cur[ch]; if (!it) return; cur[ch] = null; const el = elOf(ch); if (el) el.classList.remove('on');
    if (voiced === it) { voiced = null; if (how === 'cut') Voice.cancel(); if (Sfx.air) Sfx.air(false); if (ch === 'R') Sfx.click(); }
    jlog(how || 'end', it);
  }
  function show(it) {
    if (it.make) { const r = it.make(); if (r) { it.text = r.t; it.fact = r.fact; it.say = r.say; } }          // réponse calculée au moment de la dire, pas au moment de la question
    const el = elOf(it.ch); cur[it.ch] = it; it.t0 = S.t; last[it.ch] = S.t;
    if (el && !it.mute) { el.querySelector('b').textContent = it.ch === 'R' ? T(Game.curDisc && RADIO_ONEWAY.has(Game.curDisc.id) ? 'DIRECTION' : 'RADIO') : T(NAMES[it.who % 2]); el.querySelector('span').textContent = it.text; el.classList.add('on'); }
    it.until = S.t + 1 + Math.min(it.ch === 'R' ? 7 : 8, (it.ch === 'R' ? 2.6 : 3) + it.text.length * 0.05);
    LOG.push(it.ch + ':' + it.text); if (LOG.length > 300) LOG.shift();
    if (it.ch === 'R') Sfx.click();
    if (chanOpt(it.ch) === 2 && Voice.say(it.text, it.ch === 'R' ? 0 : 1 + it.who, it.pitch, it.rate, false, it.say)) { voiced = it; it.vEnd = null; it.until = S.t + 16; if (it.ch === 'R' && Sfx.air) Sfx.air(true); }
    if (it.onShow) it.onShow();
    jlog('show', it); if (audit) try { audit(it); } catch (e) { /* banc seulement */ }
  }
  const valid = (it) => S.t - it.born <= it.ttl && (!it.still || it.still());
  function pump() {
    if (!S) return;
    for (const ch of ['R', 'C']) {
      const it = cur[ch]; if (!it) continue;
      if (voiced === it && it.vEnd == null && S.t - it.t0 > 0.4 && !Voice.busy()) { it.vEnd = S.t; it.until = Math.max(it.t0 + 1.5, S.t + 0.6); voiced = null; if (Sfx.air) Sfx.air(false); if (ch === 'R') Sfx.click(); }
      if (S.t >= it.until) end(ch, voiced === it ? 'cut' : 'end');
    }
    for (let i = 0; i < Q.length; i++) {
      const it = Q[i];
      if (!valid(it)) { Q.splice(i--, 1); jlog('drop', it); continue; }
      const c = cur[it.ch], vo = chanOpt(it.ch) === 2 && Voice.can(it.say);
      if (c && !(it.prio >= 3 && c.prio < 3)) continue;                                         // l'encadré est pris
      if (vo && voiced && voiced !== c && !(it.prio >= 3 && voiced.prio < 3 && !(it.ch === 'C' && voiced.ch === 'R'))) continue;   // une autre voix parle encore (les commentateurs ne coupent jamais la radio)
      if (c) end(it.ch, 'cut');
      if (vo && voiced) end(voiced.ch, 'cut');
      Q.splice(i--, 1); show(it);
    }
  }
  function radio(key, par, prio, o) { return post('R', key, par, prio, o); }
  function cast(key, par, who, prio) { return post('C', key, par, prio, { who: Dire.whoOf(key), pitch: Dire.whoOf(key) ? 1.05 : 0.95, rate: 1, ttl: /^(win|pod)/.test(key) ? 16 : 0 }); }          // l'arrivée : ton ingénieur parle d'abord, puis Marc, puis Julie
  function reset() {
    S = { t: 0, leadV: -99, near: 0, startSaid: false, goSaid: false, flag: 'green', rain: false, rainHard: false, dry: false, lastLap: false, half: false, lead: -1, fuelLow: false, fuelCrit: false, tyres: false, dmg1: false, dmg2: false, pitStage: '', passes: 0, passT: -99, rivalT: -99, crashT: -99, done: false };
    Q.length = 0; JOURNAL.length = 0; cur.R = cur.C = null; voiced = null; last.R = last.C = -99; Voice.cancel(); Sfx.reset(); if (Sfx.air) Sfx.air(false);
    for (const ch of ['R', 'C']) { const el = elOf(ch); if (el) el.classList.remove('on'); }
  }
  function leaders(G) { const o = G.cars.filter((c) => !c.gone).sort((a, b) => a.rank - b.rank); return o; }
  function update(G, dt) {
    if (!S) reset();
    S.t += dt; const R = G.race, p = G.player;
    pump();
    if (R.state === 'menu') return;
    if (!S.vx) { S.vx = true; if (opt().radio === 2 || opt().cast === 2) Voix.load(); }          // les voix se téléchargent pendant la mise en grille
    if (R.state === 'grid' && !S.startSaid) { S.startSaid = true; radio('start', null, 2); cast('start', null, 0, 2); if (G.venue && G.venue.sky === 'night') post('C', 'night', null, 2, { who: 1, pitch: 1.05, rate: 1, wait: true }); }
    if (R.state === 'green' && !S.goSaid && !R.rolling) { S.goSaid = true; radio('go', null, 3); cast(G.qm && G.qm.id === 'elim' ? 'goElim' : 'go', { n: R.laps }, 1, 3); Sfx.cheer(); }
    if (R.state === 'finished') { if (!S.done) finish(G); return; }
    if (R.state !== 'green') return;
    if (R.rolling) S.flag = 'green';          // tour de lancement : ce n'est pas un drapeau jaune (ni la radio, ni le commentateur)
    else if (R.flag !== S.flag) { if (R.flag === 'yellow') { radio('yellow', null, 3, { still: () => G.race.flag === 'yellow' }); cast('yellow', null, 0, 3); } else if (S.flag === 'yellow') { radio('green', null, 3, { still: () => G.race.flag !== 'yellow' }); cast('green', null, 1, 3); } S.flag = R.flag; }
    // météo
    if (Weather.rain > 0.12 && !S.rain && !Ambiances.neige) { if (Weather.wet > 0.65 && !S.rainHard) S.rain = true; else if (S.rainDit || radio('rain', null, 2)) { S.rain = true; S.rainDit = S.dry = false; cast('rain', null, 0, 2); } }
    if (Weather.wet > 0.65 && !S.rainHard) { if (radio('rainHard', null, 2)) { S.rainHard = true; cast('rainHard', null, 1, 2); } }
    if (S.rain && !S.dry && Weather.rain < 0.03 && Weather.lineWet() < 0.25) { if (radio('dry', null, 2)) { S.dry = true; S.rain = false; S.rainHard = false; cast('dry', null, 0, 2); } }
    // tour par tour, tête de course
    const ld = leaders(G), L = ld[0];
    if (p.lapNo >= R.laps && !S.lastLap && R.t > 15) { S.lastLap = true; radio('lastLap', null, 3); if (L && ld[1]) cast(L === p ? 'lastLapMe' : ld[1] === p ? 'lastLapB' : 'lastLap', { a: L.name, b: ld[1].name }, 0, 3); }
    else if (!S.half && L && L.lapNo > R.laps / 2 && R.laps >= 6) { S.half = true; cast(L === p ? 'halfMe' : 'half', { a: L.name }, 1, 1); }
    if (S.t > S.near && opt().cast === 2) { S.near = S.t + 2; Voix.want(ld.slice(0, 3).concat(p.lapNo > 1 ? [] : ld.slice(3, 5)).map((c) => c.name)); }          // les noms des premiers, prêts avant d'en avoir besoin
    if (L && Sport.of(G).laps) {          // audit 6 : le nouveau leader doit tenir 3 s avant d'être annoncé (peloton de super-ovale : des échanges à chaque ligne droite)
      if (L.id !== S.leadC) { S.leadC = L.id; S.leadT = S.t; }
      if (S.t - S.leadT >= 3 && L.id !== S.lead) { if (S.lead >= 0 && S.t > 25) { if (L === p) radio('lead', null, 2, { still: () => p.rank === 1 }); else cast('lead', { a: L.name }, null, 2); } S.lead = L.id; }
    }
    if (R.fl && Sport.of(G).chrono && R.fl.c === p && R.fl.t !== S.flT && p.lapNo >= 3 && !p.finished) { S.flT = R.fl.t; radio('fastLap', { t: fmtTime(R.fl.t) }, 1, { ttl: 6 }); }          // audit 8 (lot D) : tu signes le meilleur tour de la course
    if (G.passes > S.passes) { if (S.t - S.passT > 40 && p.rank > 1) { const n = p.rank; radio('gain', { n }, 1, { ttl: 4, still: () => p.rank === n }); } S.passT = S.t; S.passes = G.passes; }
    // carburant, pneus, dégâts
    if (Phys.fuel && !p.out && RaceK.fuel > 0) {
      const per = Strat.lapFuel(G, p), laps = p.fuel / per,          // R3 : même estimation que l'écran multifonction (mesure bornée, 15zj)
            remain = R.laps - p.lapNo + 1;
      if (RaceK.noRefuel) {          // pas de ravitaillement dans ce sport (Grand Prix, drift, karting…) : « pense aux stands » n'aurait aucun sens
        if (!S.fuelLow && p.fuelSave && remain > 1 && radio('fuelSave', { n: laps.toFixed(1), m: remain }, 2, { ttl: 8 })) S.fuelLow = true;
      } else if (!S.fuelLow && !S.fuelCrit && laps < 2.6 && laps < remain) { if (radio('fuelLow', { n: laps.toFixed(1) }, 2, { ttl: 8 })) S.fuelLow = true; }
      if (!RaceK.noRefuel && !S.fuelCrit && laps < 1.1 && laps < remain) { if (radio('fuelCrit', null, 3)) S.fuelCrit = true; }
      if (S.fuelLow && laps > 4) { S.fuelLow = S.fuelCrit = false; }
    }
    if (p.energy != null && !p.out && !p.finished) {          // Formule électrique : même conseil que pour l'essence (avant : silence jusqu'à la panne)
      if (p.feLift && !p.eOut && !S.batt) { if (radio('battSave', null, 2, { ttl: 8, still: () => p.feLift && !p.eOut })) S.batt = S.t; } else if (!p.feLift && S.batt && S.t - S.batt > 60) S.batt = 0;
      if (p.eOut && !S.battOut && radio('battOut', null, 3)) S.battOut = true;
    }
    if (p.tire > 0.72 && !S.tyres) { if (radio('tyres', { n: Math.round(p.tire * 100) }, 2, { still: () => !p.pit })) S.tyres = true; } else if (S.tyres && p.tire < 0.3) S.tyres = false;
    if (p.dmg >= 35 && !S.dmg1) { if (radio('dmg1', { n: Math.round(p.dmg) }, 2)) S.dmg1 = true; }
    if (p.dmg >= 70 && !S.dmg2) { if (radio('dmg2', null, 3)) S.dmg2 = true; }
    if (p.heat > 116 && !S.heat) { if (radio('heat', { n: Math.round(p.heat) }, 2, { still: () => p.heat > 110 })) S.heat = true; } else if (S.heat && p.heat < 104) S.heat = false;
    if ((p.lost & 6) && !S.parts && !p.pit) { if (radio('parts', null, 1)) S.parts = true; }
    // stands
    const st = p.pit ? p.pit.stage : ''; if (st !== S.pitStage) { if (st === 'in') radio('pitIn', null, 2, { ttl: 5 }); else if (!st && S.pitStage) { radio('pitOut', null, 2, { ttl: 5 }); S.tyres = false; } S.pitStage = st; }
    // l'observateur (voitures sur les côtés, accident devant, drapeau bleu) est dans Radio (15zzd-radio.js, R3), pour toutes les séries
    // carrière : le rival est tout près
    if (G.mode === 'career' && G.career && S.t - S.rivalT > 70) {
      const rv = G.cars[G.career.rival]; if (rv && !rv.gone) { const ds = Track.wrapDelta(rv.pj.s, p.pj.s); if (Math.abs(ds) < 22 && Math.abs(rv.pj.lat - p.pj.lat) < 9) { S.rivalT = S.t; radio('rival', { n: rv.name, d: T(ds > 0 ? 'devant' : 'derrière') }, 1, { ttl: 4 }); } }
    }
  }
  function impact(G, ev) {                    // appelé pour chaque choc : accrochage de pilotes IA ou du joueur
    if (!S || G.race.state !== 'green' || ev.vn < 13) return;
    const p = G.player;
    if (ev.a === p || ev.b === p) { if (S.t - S.crashT > 8) { S.crashT = S.t; radio('crash', null, 3); } }
    else if (S.t - S.crashT > 10) { S.crashT = S.t; cast('crash', { a: ev.a.name }, null, 2); }
  }
  function stage(G, k, win, pts) { const r = G.order.filter((c) => !c.out).indexOf(G.player) + 1; radio('stage', { n: k + 1, r, p: pts }, 3); if (win) cast(win === G.player ? 'stageMe' : 'stage', { a: win.name, n: k + 1 }, null, 3); }
  function penalty(G, car, why, sec, k) { radio(why === 'warn' ? 'warn' : k === 'sg' ? 'penSG' : sec ? (k === 'f' ? 'penFin' : 'penSec') : 'penalty', sec ? { s: sec } : null, 3); }          // sec (lot 9) : pénalité en secondes ; k (audit 8, lot E) : 'f' ajoutée au temps, 'sg' stop-and-go
  function mech(G, car, kind) {               // panne ou accident spectaculaire
    if (!S) return; const me = car === G.player;
    if (me) radio(kind === 'flat' ? 'flat' : kind === 'engine' ? 'engine' : 'flip', null, 3);
    else if (kind === 'flip' || kind === 'engine') cast(kind, { a: car.name }, null, 2);
  }
  function finish(G) {
    S.done = true; const p = G.player, win = G.cars.find((c) => c.finishPos === 1), sec = G.cars.find((c) => c.finishPos === 2);
    Q.length = 0;                             // la course est finie : ce qui attendait n'a plus de sens
    if (p.out) radio('out', null, 3);
    else if (G.qm && G.qm.id === 'elim' && p.elim) { radio('elim', null, 3); return; }          // éliminé : les autres courent encore, il n'y a ni vainqueur ni deuxième à annoncer
    else if (p.penAdded > 0) { radio('finPen', { n: p.finishPos || p.rank, s: p.penAdded }, 3); Sfx.cheer(); return; }          // avec une pénalité, ni ta place ni le vainqueur ne sont sûrs (avant : « P11 », puis 18e au classement)
    else { const pos = p.finishPos || p.rank; radio(pos === 1 ? 'win' : isPod(pos) ? 'podium' : 'fin', { n: pos }, 3); }
    if (win === p) { cast('winMe', null, 0, 3); if (sec) cast('win2', { b: sec.name }, 1, 3); }
    else if (win) { cast('win', { a: win.name }, 0, 3); if (p.finishPos > 1 && isPod(p.finishPos)) cast('pod', null, 1, 3); else if (sec && sec !== p) cast('win2', { b: sec.name }, 1, 3); }
    Sfx.cheer();
  }
  /* flashback (15zzl-flashback.js) : le message affiché, la voix et la file parlaient de ce qui vient d'être effacé */
  const fbState = () => ({ last });
  function fbSet() { Q.length = 0; end('R', 'cut'); end('C', 'cut'); }
  function pluie() { if (S && radio('rain', null, 2)) S.rainDit = true; }          // averse annoncée par l'ingénieur avant les premières gouttes (Weather.annonce)
  return { pluie, fbState, fbSet, reset, update, impact, finish, mech, stage, penalty, post, radio, RADIO, CAST, LEVEL, log: LOG, journal: JOURNAL, get queue() { return Q; }, get state() { return S; }, set audit(f) { audit = f; } };
})();

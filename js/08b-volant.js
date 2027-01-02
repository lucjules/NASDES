'use strict';
/* =====================================================================
   RETOUR DE FORCE DU VOLANT (docs/VOLANT.md) : le volant durcit en virage, s'allège quand l'avant glisse, contre-braque quand l'arrière part,
   tremble sur les vibreurs et dans l'herbe.
   L'API manette du navigateur ne sait que vibrer : on parle au volant directement (WebHID : Chrome et Edge sur ordinateur, après l'accord du joueur).
   Sans volant compatible branché, rien n'est affiché, rien n'est envoyé, et la course est la même. Ce module lit la voiture, il ne la change jamais.
   ===================================================================== */
const Volant = (() => {
  /* même fabricant, même famille : des ordres de 7 octets (pilote Linux hid-lg4ff.c) */
  const MARQUE = 0x046d, MODELES = [0xc24f, 0xc266, 0xc29b, 0xc29a, 0xc299, 0xc298, 0xc294, 0xc295, 0xca03, 0xc29c];
  const LACHE = [0x13], RESSORT = [0x14], LIBRE = [0xf5];          // couper la force · rendre au volant son propre ressort · l'éteindre (sinon il s'ajoute à la force du jeu)
  const NIV = [0, 0.2, 0.4, 0.6, 0.8, 1], SEC = [0, 0.5, 1, 1.6];
  const PF = {}, M = { f: 0, gain: 0, hw: 0, dv: 0, ph: 0, ph2: 0, choc: 0, imp: 0, air: false, cote: 1 };
  let dev = null, rid = 0, taille = 7, etat = '', dit = '', occupe = false, suite = null, dernier = -1, rates = 0, libre = false, essai = null, vu = 0, sortie = 0, envois = 0;

  /* ---------- le volant branché, vu par l'API manette ---------- */
  function ids(g) { const s = String((g && g.id) || ''), m = /vendor:\s*([0-9a-f]{4}).*?product:\s*([0-9a-f]{4})/i.exec(s) || /^([0-9a-f]{4})-([0-9a-f]{4})-/i.exec(s); return m ? [parseInt(m[1], 16), parseInt(m[2], 16)] : null; }
  const connu = (g) => { const i = ids(g); return !!i && i[0] === MARQUE && MODELES.includes(i[1]); };
  const manette = () => { const g = Input.firstPad(); return g && (connu(g) || Input.isWheel(g) || Input.padMap.steer) ? g : null; };          // le volant que le jeu lit, ou rien
  const brut = (g) => { const m = Input.padMap.steer, v = g && g.axes ? g.axes[m ? m.i : 0] || 0 : 0; return m && m.inv ? -v : v; };          // −1 (gauche) à 1 (droite), sans zone morte

  /* ---------- envoi ---------- */
  function envoie(o) {          // un ordre à la fois ; s'il en arrive d'autres pendant ce temps, seul le dernier part
    if (!dev) return;
    if (occupe) { suite = o; return; }
    occupe = true; const d = dev, b = new Uint8Array(taille); b.set(o); envois++;
    let p; try { p = Promise.resolve(d.sendReport(rid, b)); } catch (e) { p = Promise.reject(e); }
    p.then(() => { rates = 0; }, () => { if (++rates > 5 && dev === d) perdu('Le volant ne répond plus : débranche-le et rebranche-le'); }).then(() => { occupe = false; const s = suite; suite = null; if (s && dev) envoie(s); });
  }
  /* f : −1 (à droite) à 1 (à gauche). 0x80 : aucune force ; en dessous, le volant part à droite */
  function pousse(f) {
    f = clamp(f || 0, -1, 1); sortie = f; const x = Math.round(128 + f * 127); if (x === dernier) return;
    if (x !== 128 && !libre) { libre = true; envoieTout([LIBRE, [0x11, 0x08, x, 0x80]]); } else envoie(x === 128 ? LACHE : [0x11, 0x08, x, 0x80]);
    dernier = x;
  }
  const envoieTout = (l) => { const d = dev; return Promise.all(!d ? [] : l.map((o) => { const b = new Uint8Array(taille); b.set(o); envois++; try { return Promise.resolve(d.sendReport(rid, b)).catch(() => {}); } catch (e) { return null; /* parti */ } })); };          // sans attendre la réponse d'avant
  function coupe() { suite = null; M.f = M.gain = M.choc = 0; if (essai) { essai = null; dit = ''; } sortie = 0; if (dev && dernier !== 128 && dernier !== -1) envoieTout([LACHE]); dernier = 128; }          // page cachée ou fermée, volant rendu : tout de suite, sans file d'attente

  /* ---------- brancher ---------- */
  const redessine = () => { if (typeof Game !== 'undefined' && Game.calibOpen) Game.renderCalib(); };
  function perdu(pourquoi) { const d = dev; dev = null; etat = pourquoi ? 'ko' : ''; dit = pourquoi || ''; suite = null; libre = false; dernier = -1; essai = null; sortie = 0; if (d) { try { const p = d.close(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* déjà fermé */ } } redessine(); }
  /* le canal de sortie : au moins 7 octets ; le volant peut se présenter en plusieurs morceaux, un seul reçoit la force */
  function canal(d) {
    let b = null; const voir = (c) => { for (const r of c.outputReports || []) { let n = 0; for (const i of r.items || []) n += (i.reportSize || 0) * (i.reportCount || 0); n = Math.ceil(n / 8); if (n >= 7 && n <= 64 && (!b || (b.id && !r.reportId))) b = { id: r.reportId || 0, n }; } for (const k of c.children || []) voir(k); };
    for (const c of d.collections || []) voir(c); return b;
  }
  const bon = (d) => d.vendorId === MARQUE && MODELES.includes(d.productId);
  async function ouvre(l) {
    const d = l.find((x) => bon(x) && canal(x)); if (!d) { if (l.length) { etat = 'ko'; dit = 'Ce volant ne reçoit pas la force du jeu'; redessine(); } return false; }
    try { if (!d.opened) await d.open(); } catch (e) { etat = 'ko'; dit = /linux/i.test(navigator.userAgent) ? 'Le système refuse l\'accès au volant. Sous Linux, il faut l\'autoriser avec une règle udev' : 'Le navigateur n\'a pas pu ouvrir le volant. Ferme les autres jeux, puis réessaie'; redessine(); return false; }
    const c = canal(d); dev = d; rid = c.id; taille = c.n; etat = 'ok'; dit = ''; rates = 0; dernier = -1; libre = false; occupe = false; suite = null; redessine(); return true;
  }
  async function connecte() {
    if (!navigator.hid) return false; let l;
    try { l = await navigator.hid.requestDevice({ filters: MODELES.map((p) => ({ vendorId: MARQUE, productId: p })) }); }
    catch (e) { dit = e && e.name === 'SecurityError' ? 'Le navigateur veut un clic : appuie sur « Connecter » avec la souris' : 'Le navigateur n\'a pas pu ouvrir le volant. Ferme les autres jeux, puis réessaie'; redessine(); return false; }
    if (!l || !l.length) { dit = 'Aucun volant choisi'; redessine(); return false; }
    const ok = await ouvre(l); if (ok) { dit = 'Appuie sur « Essayer », les mains hors du volant : il doit bouger un peu à droite, puis à gauche'; redessine(); } return ok;
  }
  async function oublie() { const d = dev; await rend(); perdu(''); try { if (d && d.forget) await d.forget(); } catch (e) { /* rien */ } redessine(); }
  const rend = () => { coupe(); if (!dev || !libre) return null; libre = false; return envoieTout([RESSORT]); };          // le volant retrouve le ressort de centrage qu'il a sans jeu
  function init() {
    addEventListener('pagehide', coupe); addEventListener('blur', () => { if (!Game.netRun) coupe(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) coupe(); });
    setInterval(() => { if (sortie && performance.now() - vu > 250) coupe(); }, 120);          // la boucle du jeu s'est arrêtée (erreur, onglet endormi) : le volant ne reste pas sous tension
    if (!navigator.hid) return;
    navigator.hid.addEventListener('connect', (e) => { if (!dev && bon(e.device)) ouvre([e.device]); });
    navigator.hid.addEventListener('disconnect', (e) => { if (e.device === dev) perdu(''); });
    navigator.hid.getDevices().then((l) => { if (!dev && l.some(bon)) ouvre(l); }, () => {});          // déjà autorisé une autre fois : rien à redemander
  }

  /* ---------- la force ----------
     Ce que les roues avant renvoient dans la colonne. « a » : angle des roues avant par rapport à la route, 1 = limite d'adhérence.
     Il vient de la position du volant (tout de suite), du virage que fait vraiment la voiture, et de la glisse de l'arrière (le volant part alors en contre-braquage).
     L'effort monte avec lui, culmine vers 0,8, puis retombe (− 17 % à la limite, − 40 % au-delà) : c'est ainsi qu'on sent l'avant lâcher.
     Freiner en tournant prend de l'adhérence : la limite arrive plus tôt, comme dans stepCar (05-car.js) */
  const couple = (a) => { const x = Math.min(1.12, Math.abs(a)); return Math.sign(a) * x * (1 - Math.pow(x / 1.25, 3)) / 0.59; };
  const forme = (v) => Math.sign(v) * Math.pow(Math.abs(v), 1.25);
  /* p : direction donnée par le volant (+ : gauche) ; seul : faux si le joueur dirige avec autre chose, le volant ne fait alors que se tenir droit */
  function force(car, p, seul, dt) {
    const v = Math.max(0, car.vf || 0), surf = car.surface | 0; carPerf(car, PF);
    const g = Math.max(3, PF.grip * (car.sol ? car.sol.grip : surf === 0 ? 1 : surf === 1 ? PH.gripApron : PH.gripGrass) * Math.sqrt(1 - 0.45 * (car.brk || 0) * (car.brk || 0))), ks = smooth01((v - 1) / 11) * (car.air || car.flip ? 0 : 1);
    const tenu = Math.min(1.1, v * v * Math.tan(PH.maxSteer) / ((car.wb || CFG.car.wheelbase) * g)), glisse = clamp((-(car.vl || 0) / (v + 3) + (car.sb || 0)) / 0.22, -1.2, 1.2);
    const a = seul ? 0.75 * forme(p) * tenu + 0.25 * clamp((car.aLat || 0) / g, -1.2, 1.2) + 0.9 * glisse : forme(p);
    const poids = clamp(0.45 + g / 45, 0.45, 1) * (1 - 0.8 * (car.lockK || 0));          // l'appui durcit la direction ; pluie, herbe et roues bloquées l'allègent
    return ks * (poids * -couple(a) + (seul ? clamp((car.pull || 0) * 0.8, -0.35, 0.35) : 0));          // après un choc, la direction tire du côté où la voiture tire
  }
  function secousses(car, dt) {
    const v = Math.abs(car.vf || 0), surf = car.surface | 0, sol = !car.air && v > 3, max = 0.35 / Math.max(dt, 1 / 144); let s = 0;
    const onde = (amp, hz) => { M.ph = (M.ph + Math.min(hz, max) * dt) % 1; s += amp * Math.sin(M.ph * 2 * Math.PI); };
    if (sol && surf < 2 && Track.kerbAt(car.pj.s, car.pj.lat)) onde(0.32 * clamp(0.45 + v / 70, 0, 1), clamp(v / 1.4, 9, 22));
    else if (sol && surf >= 2) { onde(0.2 * clamp(0.3 + v / 40, 0, 1), clamp(v / 2.4, 5, 13)); M.ph2 = (M.ph2 + Math.min(clamp(v / 5.3, 2, 7), max) * dt) % 1; s += 0.12 * Math.sin(M.ph2 * 2 * Math.PI); }
    else if (sol && car.lockK > 0.05) onde(0.18 * car.lockK, 15);
    else if (sol && Track.dirt) onde(0.06 * clamp(v / 30, 0, 1), clamp(v / 2, 5, 14));
    /* un choc, ou l'atterrissage après une bosse : une secousse brève */
    const imp = car.impact || 0; if (imp > M.imp + 1.5) { M.cote = Math.abs(car.w) > 0.05 ? Math.sign(car.w) : -M.cote; M.choc = Math.max(M.choc, clamp((imp - M.imp) / 18, 0.25, 0.9)); } M.imp = imp;
    if (M.air && !car.air) { M.cote = -M.cote; M.choc = Math.max(M.choc, 0.45); } M.air = !!car.air;
    s += M.cote * M.choc; M.choc *= Math.exp(-dt / 0.08); if (M.choc < 0.01) M.choc = 0;
    return s;
  }
  /* le joueur tient la voiture : ni menu, ni pause, ni replay, ni pilote automatique (stands, coéquipier, après l'arrivée) */
  function conduit(G) {
    const R = G.race, p = G.player, s = R && R.state;
    return !!(p && (s === 'green' || s === 'qualy' || s === 'finished') && !G.paused && !G._loadHold && !document.hidden && !p.ai && p.ctrl === G.playerCtrl && !p.out && !p.hs && !p.gone && !p.hold && !Nav.menuOn() && !Photo.on && !Replay.on.v && !Flashback.on);
  }
  /* une fois par image, course ou pas (16-main.js) */
  function frame(dt) {
    if (!dev) return; vu = performance.now();
    if (essai) return essaie(dt);
    const o = Game.profile && Game.profile.opt, niv = o ? NIV[o.ffb] || 0 : 0, g = manette();
    if (!niv || !g || !connu(g) || !conduit(Game)) { M.gain = 0; M.f = 0; M.choc = 0; M.imp = Game.player ? Game.player.impact || 0 : 0; M.air = false; pousse(0); if (o && !o.ffb && libre) rend(); return; }
    const car = Game.player, mi = Miroir.s, p = (Input.padOut.fin || 0) * mi, hw = -brut(g) * mi, seul = Math.abs(Input.state.steer * mi - p) < 0.06;
    M.dv += ((hw - M.hw) / Math.max(dt, 1e-3) - M.dv) * (1 - Math.exp(-dt / 0.03)); M.hw = hw;
    M.gain = Math.min(1, M.gain + dt / 0.8);          // la force arrive en douceur, elle part d'un coup
    M.f += (force(car, p, seul, dt) - clamp(M.dv * 0.2, -0.5, 0.5) - M.f) * (1 - Math.exp(-dt / 0.03));          // amorti : le volant lâché revient au centre sans osciller
    const s = secousses(car, dt) * (SEC[o.ffbv] == null ? 1 : SEC[o.ffbv]);
    pousse(clamp(M.f + s, -1, 1) * Miroir.s * M.gain * niv * (o.ffbi ? -1 : 1));
  }

  /* ---------- essai ----------
     Une petite poussée à droite, une à gauche. Le jeu lit le volant pendant ce temps : s'il part du mauvais côté, le sens est corrigé tout seul */
  const PAS = [[0.3, 0], [0.4, -0.3], [0.35, 0], [0.4, 0.3], [0.3, 0]];
  function lance() { if (!dev) return; essai = { i: 0, t: 0, d: [], x0: brut(manette()) }; dit = 'Le volant bouge un peu à droite, puis à gauche…'; redessine(); }
  function essaie(dt) {
    const E = essai, o = Game.profile.opt, g = manette(), x = brut(g), p = PAS[E.i]; pousse(p[1] * (o.ffbi ? -1 : 1)); E.t += dt; if (E.t < p[0]) return;
    E.d.push(x - E.x0); E.x0 = x; E.t = 0; if (++E.i < PAS.length) return;
    essai = null; pousse(0); const m = E.d[1] - E.d[3];          // à droite pendant la première poussée, à gauche pendant la seconde : positif
    if (m > 0.012) dit = 'Tout va bien : le volant obéit dans le bon sens';
    else if (m < -0.012) { dit = 'Le volant partait à l\'envers : le sens est corrigé'; Game.setOpt('ffbi', o.ffbi ? 0 : 1); }
    else dit = 'Aucun mouvement vu. Lâche le volant, vérifie qu\'il est branché au secteur, puis réessaie';
    redessine();
  }

  /* ---------- dans Réglages, Commandes, sous MANETTE / VOLANT ---------- */
  function lignes(G) {
    const g = manette(); if (!g) return '';
    const b = (a, t, on) => '<div class="chip' + (on ? ' on' : '') + '" data-act="volant:' + a + '" role="button">' + T(t) + '</div>', c = connu(g);
    const txt = !navigator.hid ? 'Seulement avec Chrome ou Edge, sur ordinateur' : !c ? 'Pas encore possible avec ce volant' : dit || (dev ? 'Le volant est connecté' : 'Le volant durcit en virage, s\'allège quand l\'avant glisse et tremble sur les vibreurs. Le navigateur demande ton accord une seule fois');
    return '<div class="srow" id="ffbRow"><div class="sl"><b>' + T('Retour de force') + '</b><small>' + T(txt) + '</small></div><div class="chips">' + (!navigator.hid || !c ? '' : dev ? b('essai', 'Essayer', !!essai) + b('oublie', 'Déconnecter') : b('connecte', 'Connecter')) + '</div></div>' + (dev && c ? G.optRows(['ffb']) : '');
  }
  const act = (a) => (a === 'connecte' ? connecte() : a === 'oublie' ? oublie() : a === 'essai' ? lance() : null);
  return { init, frame, force, couple, lignes, act, connecte, ouvre, coupe, conduit, connu, canal, MODELES, get pret() { return !!dev; }, get branche() { return !!manette(); }, get invite() { return !!navigator.hid && !dev && connu(manette()); }, get etat() { return etat; }, get dit() { return dit; }, get sortie() { return sortie; }, get envois() { return envois; }, get essai() { return !!essai; }, M };
})();
Object.assign(I18N.en, {
  'Volant détecté : tourne-le, appuie sur les pédales. La barre montre ce que le jeu reçoit.': 'Wheel detected: turn it, press the pedals. The bar shows what the game receives.',
  'Volant reconnu. Retour de force : Réglages, Commandes': 'Wheel recognised. Force feedback: Settings, Controls',
  'Retour de force': 'Force feedback', 'Connecter': 'Connect', 'Déconnecter': 'Disconnect', 'Essayer': 'Try it',
  'Seulement avec Chrome ou Edge, sur ordinateur': 'Only with Chrome or Edge, on a computer', 'Pas encore possible avec ce volant': 'Not possible with this wheel yet',
  'Le volant durcit en virage, s\'allège quand l\'avant glisse et tremble sur les vibreurs. Le navigateur demande ton accord une seule fois': 'The wheel gets heavier in corners, lighter when the front slides, and shakes on the kerbs. The browser asks for your permission only once',
  'Le volant est connecté': 'The wheel is connected', 'Aucun volant choisi': 'No wheel chosen',
  'Appuie sur « Essayer », les mains hors du volant : il doit bouger un peu à droite, puis à gauche': 'Press “Try it” with your hands off the wheel: it should move a little to the right, then to the left',
  'Le volant bouge un peu à droite, puis à gauche…': 'The wheel moves a little to the right, then to the left…',
  'Tout va bien : le volant obéit dans le bon sens': 'All good: the wheel turns the right way', 'Le volant partait à l\'envers : le sens est corrigé': 'The wheel was turning the wrong way: direction corrected',
  'Aucun mouvement vu. Lâche le volant, vérifie qu\'il est branché au secteur, puis réessaie': 'No movement seen. Let go of the wheel, check that it is plugged into the mains, then try again',
  'Le volant ne répond plus : débranche-le et rebranche-le': 'The wheel no longer answers: unplug it and plug it back in', 'Ce volant ne reçoit pas la force du jeu': 'This wheel does not accept the game\'s force',
  'Le système refuse l\'accès au volant. Sous Linux, il faut l\'autoriser avec une règle udev': 'The system refuses access to the wheel. On Linux, it must be allowed with a udev rule',
  'Le navigateur n\'a pas pu ouvrir le volant. Ferme les autres jeux, puis réessaie': 'The browser could not open the wheel. Close other games, then try again',
  'Le navigateur veut un clic : appuie sur « Connecter » avec la souris': 'The browser needs a click: press “Connect” with the mouse',
  'Force du volant': 'Wheel force', 'À 60 %, un long relais reste reposant': 'At 60%, a long stint stays comfortable', 'Coupée': 'Off',
  'Secousses du volant': 'Wheel shaking', 'Vibreurs, herbe, roues bloquées et chocs': 'Kerbs, grass, locked wheels and hits',
  'Sens de la force': 'Force direction', 'À changer si le volant part tout seul vers la butée. « Essayer » le corrige': 'Change it if the wheel runs to its stop by itself. “Try it” fixes it', 'Normal': 'Normal', 'Inversé': 'Reversed'
});

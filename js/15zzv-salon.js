'use strict';
/* =====================================================================================================================
   EN LIGNE (4/4) : salons, course entre amis, championnat en ligne, salons publics et partie rapide.

   Le salon : un code de 8 caractères (les anciens de 6 restent acceptés) ; l'hôte (celui qui l'a créé) choisit la course, jusqu'à 8 pilotes, l'IA complète
   le plateau. La course : tout le monde part du même tirage (même graine, mêmes réglages : ceux de l'hôte) ; chacun pilote
   SA voiture chez lui ; l'hôte fait rouler l'IA et arbitre (arrivées, classement, points du championnat). Les autres
   voitures sont des « marionnettes » : leur position arrive par le réseau (20 fois par seconde), affichée 0,1 s en
   arrière et lissée. Chez chacun, sa voiture est toujours la n° 0 du jeu : la n° 0 de l'hôte et la sienne sont échangées.
   Règles d'une course en ligne : départ arrêté commun, pas de drapeau jaune ni de pénalités ni de pannes, pas de
   flashback ; la pause ne fige rien (l'IA conduit pendant la pause, et quand l'onglet est caché).
   Si l'hôte s'en va pendant la course, l'IA reprend les voitures chez chacun et la course se finit sans lui.
   ===================================================================================================================== */
const ROOM_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', ROOM_MAX = 8, NET_HZ = 20, NET_DELAY = 0.1, NET_MUET = 0.8, LOBBY_TOPIC = 'ovalia-room-LOBBY';
const netId = (n) => { const b = new Uint8Array(n || 10); crypto.getRandomValues(b); let s = ''; for (const x of b) s += ROOM_ABC[x & 31]; return s; };
const netNow = () => performance.now() / 1000;
/* durée affichée au salon : un derby n'a pas de tours, il finit quand il ne reste qu'une voiture */
const netLaps = (c) => !c.fun && Sport.of(CAT[c.cat].disc).laps, netDur = (c) => (c.fun ? T('environ 3 min') : netLaps(c) ? durLabel(c.laps) : T('3 min au plus'));
const netName = () => (Online.me && Online.me.name) || (Online.guest && Online.guest.name) || T('Pilote');          // pilote en ligne, sinon pseudo d'invité (15zzw-comptes.js)
const roomCodeOk = (c) => /^[A-HJ-NP-Z2-9]{6}([A-HJ-NP-Z2-9]{2})?$/.test(c);          // nouveaux codes de 8 ; les anciens de 6 restent valables
const roomCodeIn = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
/* circuits possibles en ligne : ceux du jeu, plus ceux que l'hôte a créés (D51) : leur définition (code OVT2, ~2 000 car.)
   part dans la configuration du salon ; l'invité l'inscrit sous l'id temporaire « usrnet », jamais sauvegardé chez lui,
   et le retire en quittant le salon. Le nom est filtré comme le chat à l'arrivée. */
const netTracks = (cat) => DISC[CAT[cat].disc].tracks.filter((t) => TRACKS[t] && !TRACKS[t].user);
const netOwnCirc = () => { try { return Game.root.meta.circ || []; } catch (e) { return []; } };
const netUserTracks = (cat) => netOwnCirc().filter((c) => TRACKS[c.id] && DISC[CAT[cat].disc].tracks.includes(c.id)).map((c) => c.id);
const netAllTracks = (cat) => netTracks(cat).concat(netUserTracks(cat));
function netGuestCirc(code) {
  if (typeof code !== 'string' || code.length > 6000 || typeof CircShare === 'undefined') return false;
  const r = CircShare.decode(code); if (!r) return false;
  r.id = 'usrnet'; r.name = typeof netFilter === 'function' ? netFilter(r.name) : r.name;
  if (!CE.register(r)) return false;
  if (TRACKS.usrnet) TRACKS.usrnet.netTemp = true;
  return true;
}
const NET_AI = [0, 3, 5, 7, 11, 15, 21, 25, 29];          // plateaux d'endurance et de régionale : jusqu'à 30 voitures
const NET_ROUNDS = [[1, 'Course seule'], [3, 'Championnat · 3 manches'], [5, 'Championnat · 5 manches']];

/* peinture d'un pilote (couleurs, numéro, motif, modèle de voiture choisi dans chaque catégorie) : envoyée aux autres, contrôlée à l'arrivée */
function netPaint(G) {
  try { const P = G.root.meta.paint, lv = G.playerLivery(), Rl = Garage.rules(G, lv, null, null, false); return { b: Rl.body | 0, a: Rl.acc | 0, num: P.num | 0, lv, mdl: Modeles.san(G.root.meta.mdl), fk: KartFun.own() }; } catch (e) { return null; }
}
function netPaintSan(p) {
  if (!p || typeof p !== 'object') return null;
  const col = (v) => (Number.isInteger(v) && v >= 0 && v <= 0xffffff ? v : null), b = col(p.b), a = col(p.a); if (b == null || a == null) return null;
  const lv = p.lv && typeof p.lv === 'object' ? p.lv : {}, pats = LIVERY.PATTERNS.map((x) => x.id);
  return { b, a, num: clamp(p.num | 0, 0, 99), mdl: Modeles.san(p.mdl), fk: KartFun.fkSan(p.fk), lv: { pat: pats.includes(lv.pat) ? lv.pat : pats[0], rim: LIVERY.RIMS.includes(lv.rim) ? lv.rim : null, wing: clamp(lv.wing | 0, 0, LIVERY.WINGS.length - 1), font: clamp(lv.font | 0, 0, LIVERY.FONTS.length - 1), ncol: LIVERY.NUMCOL.includes(lv.ncol) ? lv.ncol : 0xffffff, logo: clamp(lv.logo == null ? -1 : lv.logo | 0, -1, 7), kit: clamp(lv.kit | 0, 0, CUSTOM.KIT.length - 1), smk: clamp(lv.smk | 0, 0, CUSTOM.SMK.length - 1) } };
}
function netApplyPaint(car, p, name) {
  if (name) { car.name = String(name).slice(0, 20); car.tag = car.name.replace(/\s+/g, '').slice(0, 3).toUpperCase() || 'ONL'; }
  if (!p) return; if (KartFun.active()) car.fk = p.fk;          // Kart fun : son kart et sa tenue
  try { car.color = p.b; car.accent = p.a; car.num = p.num; car.fxPal = null; car._paintSig = null; rebuildCar(car, car.kind || 'stock', Object.assign({}, p.lv, { mdl: (p.mdl || {})[car.kind || 'stock'] | 0 })); } catch (e) { console.warn('[en ligne] peinture', e); }
}
const netCatName = (k, fun, era) => (fun === 2 ? T('Course fun') + ' · ' : '') + T(fun === 1 && k === 'kart' ? 'Kart fun' : CAT[k].name) + (era && Epoques.has(k) ? ' · ' + T(Epoques.get(k, era).name) : '');          // catégorie écrite dans les salons
const netNameSan = (n) => { const s = Online.cleanName(n); return s || T('Pilote'); };

/* ---------- le salon ---------- */
const NetRoom = {
  on: false, host: false, code: '', self: '', sig: null, hostId: '', hostPeer: null, peers: new Map(),
  st: 'idle', cfg: null, champ: null, pub: false, ready: false, list: [], busy: '', draft: '', joinT: 0,
  defCfg() { const q = quickCfg(), k = CAT[q.cat] && catFree(CAT[q.cat]) ? q.cat : 'stock'; return { cat: k, track: netAllTracks(k).includes(q.track) ? q.track : netTracks(k)[0], laps: Math.min(q.laps | 0, 5), skill: q.skill | 0, ai: 7, weather: q.weather | 0, sky: q.sky || 'day', dmg: q.dmg | 0, phys: q.phys | 0, rounds: 1, fun: 0, fspd: 1, fgrav: 0, fmix: 1, fjeu: 0, grid: 0, start: 0, yellow: 0, qualy: 0, feAtk: Save.opt.feAtk | 0,          // volet E : grille au classement, départ lancé sur ovale, neutralisations en salon privé, mode attaque FE (champs optionnels : les anciens clients les ignorent)
      era: Epoques.has(k) ? Epoques.clean(k, q.era) : '' }; },
  cfgSan(c, fromNet) {
    const d = this.defCfg(); if (!c || typeof c !== 'object') return d;
    const k = CAT[c.cat] && catFree(CAT[c.cat]) ? c.cat : d.cat, W = SETTINGS.find((s) => s.key === 'weather'), DM = SETTINGS.find((s) => s.key === 'dmg');
    const TL = netTracks(k), fun = c.fun === 2 ? 2 : k === 'kart' && c.fun ? 1 : 0, F = Fun.san({ spd: c.fspd, grav: c.fgrav, mix: c.fmix, jeu: c.fjeu });          // 1 Kart fun, 2 Course fun : sans dégâts, leur conduite à eux, comme en course rapide
    let track = TL.includes(c.track) ? c.track : TL[0], uc = '';
    if (fromNet && c.uc) { if (netGuestCirc(c.uc)) { track = 'usrnet'; uc = c.uc; } }          // circuit de l'hôte, inscrit temporairement
    else if (!fromNet && netUserTracks(k).includes(c.track)) { const own = netOwnCirc().find((x) => x.id === c.track); if (own) { track = c.track; try { uc = CircShare.encode(own); } catch (e) { uc = ''; } if (!uc) track = TL[0]; } }
    return { cat: k, track, uc, laps: clamp(c.laps | 0, 0, 5), grid: clamp(c.grid | 0, 0, 1), start: clamp(c.start | 0, 0, 1), yellow: (this.host && this.pub) || fun || !Sport.of(CAT[k].disc).yellow ? 0 : clamp(c.yellow | 0, 0, 1),          // pas de neutralisation dans les sports sans drapeau jaune (drift, derby, monster), comme les qualifs
      qualy: (this.host && this.pub) || fun || !Sport.of(CAT[k].disc).quali ? 0 : clamp(c.qualy | 0, 0, 2), feAtk: clamp(c.feAtk == null ? Save.opt.feAtk | 0 : c.feAtk | 0, 0, 3),          // durée jusqu'à 25 % ; neutralisations seulement en salon privé
      skill: clamp(c.skill | 0, 0, 100), ai: clamp(c.ai | 0, 0, 39), weather: clamp(c.weather | 0, 0, W.opts.length - 1),
      sky: QUICK_SKIES.some((s) => s[0] === c.sky) ? c.sky : 'day', dmg: fun ? 0 : clamp(c.dmg | 0, 0, DM.opts.length - 1), phys: fun ? 0 : clamp(c.phys | 0, 0, PHYS_MODES.length - 1), rounds: NET_ROUNDS.some((r) => r[0] === c.rounds) ? c.rounds : 1, fun, fspd: F.spd, fgrav: F.grav, fmix: F.mix, fjeu: 0, era: Epoques.has(k) ? Epoques.clean(k, c.era) : '' };
  },
  /* une course est lancée (dès le clic de l'hôte, jusqu'à la fin pour tous) : plus personne ne peut se dire prêt */
  locked() { return this.st === 'race' && !(this.host && NetRace.ended); },
  humans() { return 1 + [...this.peers.values()].filter((P) => P.hi).length; },
  nextTrack() { const C = this.champ; return C && C.r < C.tracks.length ? C.tracks[C.r] : this.cfg.track; },          // la prochaine course (en championnat : la manche à venir)
  cap(c) { return Math.min(ROOM_MAX, catMaxField((c || this.cfg).cat)); },          // places du salon : jamais plus que ce que la catégorie fait courir (le drift : 2)
  maxAi(c) { return Math.max(0, catMaxField((c || this.cfg).cat) - this.humans()); },
  /* later : on laisse partir les derniers messages (au revoir) avant de couper */
  reset(later) {
    const ps = [...this.peers.values()].map((P) => P.p).concat(this.hostPeer ? [this.hostPeer] : []), sig = this.sig;
    const cut = () => { for (const p of ps) { try { p.close('leave'); } catch (e) { /* */ } } if (sig) { try { sig.leave(); } catch (e) { /* */ } } };
    if (later) setTimeout(cut, 250); else cut();
    clearInterval(this._ping); clearInterval(this._cs); clearTimeout(this._sigRe); clearTimeout(this._joinTmo); Lobby.unannounce(); NetClock.reset();
    if (TRACKS.usrnet) { try { CE.unregister('usrnet'); } catch (e) { /* déjà retiré */ } }          // circuit de l'hôte : temporaire, jamais gardé
    Object.assign(this, { on: false, host: false, code: '', self: '', sig: null, hostId: '', hostPeer: null, st: 'idle', cfg: null, champ: null, pub: false, ready: false, starting: false, list: [], busy: '' });
    this.peers = new Map();
  },
  redraw() { const G = Game; if (G.quickOpen && G.qTab === 'online') G.renderQuick(); },
  say(t, bad) { Online.msg = { t, bad: !!bad }; this.redraw(); },
  /* ---------- hôte ---------- */
  async create(pub) {
    if (this.on || this.busy) return;
    this.busy = 'create'; this.redraw();
    for (let tries = 0; tries < 3; tries++) {
      const code = netId(8), self = netId(), sig = netSignal('ovalia-room-' + code, self);
      try { await sig.join({ h: 1, n: netName(), v: NET_VER }); } catch (e) { this.busy = ''; this.say(T('Connexion au serveur de salons impossible : réessaie plus tard.'), true); return; }
      if ([...sig.peers.values()].some((m) => m && m.h)) { sig.leave(); continue; }          // code déjà pris (très rare) : un autre
      Object.assign(this, { on: true, host: true, code, self, sig, st: 'lobby', cfg: this.defCfg(), champ: null, pub: !!pub, busy: '' });
      this.cfg.ai = Math.min(this.cfg.ai, this.maxAi());
      sig.on('join', (id, meta) => this.hostAccept(id, meta));
      sig.on('leave', (id) => { const P = this.peers.get(id); if (P && !P.p.open) this.drop(id); });
      sig.on('signal', (from, d) => { const P = this.peers.get(from); if (P) P.p.signal(d); });
      sig.on('closed', () => this.hostResig());
      for (const [id, m] of sig.peers) this.hostAccept(id, m);
      this._ping = setInterval(() => { for (const P of this.peers.values()) if (P.p.open) P.p.send({ t: 'pi', a: netNow() }); }, 2000);
      if (this.pub) Lobby.announce();
      Online.msg = null; this.redraw(); return;
    }
    this.busy = ''; this.say(T('Connexion au serveur de salons impossible : réessaie plus tard.'), true);
  },
  /* la signalisation de l'hôte est tombée : les liaisons déjà ouvertes continuent ; on la rouvre pour les nouveaux venus */
  hostResig() {
    if (!this.on || !this.host) return;
    clearTimeout(this._sigRe);
    this._sigRe = setTimeout(async () => {
      if (!this.on || !this.host) return;
      const sig = netSignal('ovalia-room-' + this.code, this.self);
      try { await sig.join({ h: 1, n: netName(), v: NET_VER }); } catch (e) { this.hostResig(); return; }
      if (!this.on) { sig.leave(); return; }
      this.sig = sig;
      for (const P of this.peers.values()) P.p.sig = sig;
      sig.on('join', (id, meta) => this.hostAccept(id, meta));
      sig.on('leave', (id) => { const P = this.peers.get(id); if (P && !P.p.open) this.drop(id); });
      sig.on('signal', (from, d) => { const P = this.peers.get(from); if (P) P.p.signal(d); });
      sig.on('closed', () => this.hostResig());
      for (const [id, m] of sig.peers) this.hostAccept(id, m);
      if (this.pub) Lobby.announce(true);
    }, 3000);
  },
  hostAccept(id, meta) {
    if (!this.on || !this.host || this.peers.has(id) || !meta || meta.h || typeof id !== 'string') return;
    if (this.peers.size >= 2 * ROOM_MAX) return;
    const p = new NetPeer(this.sig, id, true), P = { id, p, n: '', hi: false, ready: false, ping: 0, paint: null, g: -1, pid: '' };
    this.peers.set(id, P);
    p.on('msg', (m) => this.hostMsg(P, m));
    p.on('state', (b) => NetRace.onState(P, b));
    p.on('close', () => this.drop(id));
  },
  hostMsg(P, m) {
    if (m.t === 'hi') {
      if (m.v !== NET_VER) { P.p.send({ t: 'bye', why: 'ver' }); setTimeout(() => P.p.close('ver'), 300); return; }
      if (!P.hi && (this.humans() >= this.cap())) { P.p.send({ t: 'bye', why: 'full' }); setTimeout(() => P.p.close('full'), 300); return; }
      P.n = netNameSan(m.n); P.paint = netPaintSan(m.paint); P.hi = true; P.ready = false; P.cap = m.cap | 0;
      this.cfg.ai = Math.min(this.cfg.ai, this.maxAi());
      Game.toast(T('{n} rejoint le salon', { n: P.n }), 1800); this.sendRoom(); return;
    }
    if (!P.hi) return;
    if (m.t === 'rdy') { P.ready = !!m.r && !this.locked(); this.sendRoom(); return; }          // course lancée : refusé, la liste renvoyée remet son bouton à jour
    if (m.t === 'po' && isFinite(m.a)) { P.ping = Math.round(clamp((netNow() - m.a) * 1000, 0, 9999)); return; }
    if (m.t === 'cs' && isFinite(m.a)) { P.p.send({ t: 'cs', a: +m.a, h: netNow() }); return; }          // mesure d'horloge de l'invité
    if (m.t === 'ld') { P.loaded = true; NetRace.checkGo(); return; }
    if (m.t === 'me') { if (NetRace.live && P.g > 0 && !P.me && m.ft > 0) P.me = { ft: +m.ft, pts: Math.max(0, m.pts | 0) }; return; }          // son arrivée, à sa propre montre
    if (m.t === 'fx') { NetRace.onFx(P, m); return; }          // objet, pouvoir ou choc d'un mode fun
    if (m.t === 'quit') { NetRace.humanLeft(P); return; }
    if (m.t === 'qlap') { NetRace.qReport(P, m); return; }          // meilleur tour déclaré en qualifications : l'hôte le recoupe avec les positions reçues
    if (m.t === 'inc') {          // accident signalé par un invité : l'hôte arbitre la neutralisation (salon privé, option activée)
      const G = Game, c = G.cars[P.g], now = netNow();
      if (NetRace.live && NetRace.cfg && NetRace.cfg.yellow && G.race.state === 'green' && c && !c.absent && now - (P._incT || 0) > 15
        && (c.out || c.dmg >= 50 || Math.hypot(c.vx, c.vz) < 10)) { P._incT = now; Rules.caution(G, 'crash'); }
      return; }
  },
  drop(id) {
    const P = this.peers.get(id); if (!P) return;
    this.peers.delete(id); try { P.p.close('drop'); } catch (e) { /* */ }
    if (P.hi) { Game.toast(T('{n} a quitté le salon', { n: P.n }), 1800); NetRace.humanLeft(P); }
    this.sendRoom();
  },
  roomMsg() {
    const pl = [{ id: this.self, n: netName(), h: 1, r: 1, ping: 0 }].concat([...this.peers.values()].filter((P) => P.hi).map((P) => ({ id: P.id, n: P.n, h: 0, r: P.ready ? 1 : 0, ping: P.ping })));
    return { t: 'room', code: this.code, pub: this.pub ? 1 : 0, st: this.st, sl: NetRace.starting ? 1 : 0, cfg: this.cfg, champ: this.champ ? { tracks: this.champ.tracks, r: this.champ.r, table: champNetTable(this.champ).slice(0, 12) } : null, pl };
  },
  sendRoom() {
    if (!this.on || !this.host) return;
    const m = this.roomMsg(); this.list = m.pl;
    for (const P of this.peers.values()) if (P.hi) P.p.send(m);
    if (this.pub) Lobby.announce();
    this.redraw();
  },
  kick(id) { const P = this.peers.get(id); if (!P) return; P.p.send({ t: 'bye', why: 'kick' }); setTimeout(() => this.drop(id), 200); },
  /* ---------- invité ---------- */
  async join(code) {
    code = roomCodeIn(code);
    if (this.on || this.busy) return;
    if (!roomCodeOk(code)) { this.say(T('Code de salon invalide : 8 lettres ou chiffres (les anciens codes de 6 marchent aussi).'), true); return; }
    this.busy = 'join'; Online.msg = null; this.redraw();
    const self = netId(), sig = netSignal('ovalia-room-' + code, self), early = [];
    let onSig = (from, d) => { if (early.length < 80) early.push([from, d]); };          // l'offre de l'hôte peut arriver avant la fin de l'entrée dans le canal
    sig.on('signal', (from, d) => onSig(from, d));
    try { await sig.join({ h: 0, n: netName(), v: NET_VER }); } catch (e) { this.busy = ''; this.say(T('Connexion au serveur de salons impossible : réessaie plus tard.'), true); return; }
    let hostId = '';
    for (let i = 0; i < 12 && !hostId; i++) { for (const [id, m] of sig.peers) if (m && m.h) { hostId = id; break; } if (!hostId) await new Promise((r) => setTimeout(r, 200)); }
    if (!hostId) { sig.leave(); this.busy = ''; this.say(T('Salon introuvable : vérifie le code.'), true); return; }
    Object.assign(this, { on: true, host: false, code, self, sig, hostId, st: 'joining', busy: '', ready: false, list: [], cfg: null, champ: null, joinT: Date.now() });
    onSig = (from, d) => {
      if (from !== this.hostId || !this.on || this.sig !== sig) return;
      if (!this.hostPeer) {
        const p = this.hostPeer = new NetPeer(sig, from, false);
        p.on('open', () => { p.send({ t: 'hi', n: netName(), v: NET_VER, cap: 2, paint: netPaint(Game), b: typeof Arbitre !== 'undefined' ? Arbitre.base() : '' })          // cap : 1 = options du volet E (grille, départ lancé, neutralisations, 25 %) ; 2 = + qualifications synchronisées
          });          // b : empreinte des réglages du jeu (15zzz-arbitre.js)
        p.on('msg', (m) => this.guestMsg(m));
        p.on('state', (b) => NetRace.onState(null, b));
        p.on('close', (why) => this.hostGone(why));
      }
      this.hostPeer.signal(d);
    };
    for (const [f, d] of early.splice(0)) onSig(f, d);
    this.draft = '';
    sig.on('leave', (id) => { if (id === this.hostId && (!this.hostPeer || !this.hostPeer.open)) this.hostGone('left'); });
    sig.on('closed', () => { /* la liaison directe avec l'hôte suffit : la signalisation ne sert plus */ });
    this._joinTmo = setTimeout(() => { if (this.on && !this.host && this.st === 'joining') this.hostGone('timeout'); }, 22000);
    this.redraw();
  },
  guestMsg(m) {
    if (m.t === 'room') {
      clearTimeout(this._joinTmo);
      const first = this.st === 'joining';
      this.st = m.st === 'race' ? 'race' : 'lobby'; this.starting = !!m.sl; this.cfg = this.cfgSan(m.cfg, true); this.pub = !!m.pub;
      if (!this.cfg.uc && TRACKS.usrnet && !NetRace.live) CE.unregister('usrnet');          // l'hôte est revenu à un circuit du jeu
      this.list = Array.isArray(m.pl) ? m.pl.slice(0, ROOM_MAX).map((x) => ({ id: String(x.id).slice(0, 40), n: netNameSan(x.n), h: x.h ? 1 : 0, r: x.r ? 1 : 0, ping: clamp(x.ping | 0, 0, 9999) })) : [];
      this.champ = m.champ && Array.isArray(m.champ.tracks) ? { tracks: m.champ.tracks.filter((t) => TRACKS[t]).slice(0, 5), r: clamp(m.champ.r | 0, 0, 5), table: Array.isArray(m.champ.table) ? m.champ.table.slice(0, 12).map((x) => ({ n: netNameSan(x.n), p: clamp(x.p | 0, 0, 9999), me: x.k === 'h:' + this.self })) : [] } : null;
      if (first) {
        this.sig.track({ h: 0, n: netName(), v: NET_VER, in: 1 }); Game.toast(T('Tu es dans le salon {c}', { c: this.code }), 1800);
        NetClock.reset(); NetClock.burst(); clearInterval(this._cs); this._cs = setInterval(() => NetClock.ping(), 2000);          // horloge de l'hôte, pour partir au même instant
      }
      this.redraw(); return;
    }
    if (m.t === 'pi') { if (this.hostPeer) this.hostPeer.send({ t: 'po', a: m.a }); return; }
    if (m.t === 'cs') { NetClock.got(m); return; }
    if (m.t === 'start') {
      const G = Game;
      if (!G.netRun && ['grid', 'countdown', 'green', 'qualy'].includes(G.race.state)) {          // en pleine course hors ligne : on ne l'interrompt pas, l'IA prend ta place là-bas
        if (this.hostPeer) this.hostPeer.send({ t: 'quit' }); G.toast(T('Le salon {c} part sans toi : tu étais en course', { c: this.code }), 2600); return;
      }
      NetRace.begin(G, m); return;
    }
    if (m.t === 'go') { NetRace.go(Game, m); return; }
    if (m.t === 'fx') { NetRace.onFx(null, m); return; }
    if (m.t === 'fin') { NetRace.onFin(Game, m); return; }
    if (m.t === 'end') { NetRace.onEnd(Game, m); return; }
    if (m.t === 'cau') { if (NetRace.live && NetRace.cfg && NetRace.cfg.yellow) { NetRace._fromHost = true; Rules.caution(Game, m.why === 'stage' ? 'stage' : 'crash'); NetRace._fromHost = false; } return; }
    if (m.t === 'stg') { const k = clamp(m.k | 0, 0, 3); NetRace._stg = NetRace._stg || {}; if (NetRace.live && NetRace.cfg && NetRace.cfg.yellow && !NetRace._stg[k]) { NetRace._stg[k] = 1; NetRace._fromHost = true; Rules.stageEnd(Game, k); NetRace._fromHost = false; Game.race.stageNo = Math.max(Game.race.stageNo | 0, k + 1); } return; }
    if (m.t === 'qtab') { NetRace.qTab(m); return; }          // classement des qualifications, arbitré par l'hôte
    if (m.t === 'qend') { NetRace.qEnd(m); return; }
    if (m.t === 'qabort') { if (NetRace.live && NetRace.phase === 'qualy') { NetRace.stop(Game); Game.race.state = 'menu'; Game.toast(T('L\'hôte a annulé les qualifications : retour au salon'), 3600); Game.showQuick('online'); } return; }
    if (m.t === 'bye') { this.byeWhy = m.why; return; }
  },
  hostGone(why) {
    if (!this.on || this.host) return;
    const was = this.st, w = this.byeWhy || why; this.byeWhy = '';
    this.reset();
    if (NetRace.live) { NetRace.orphan(Game); return; }
    this.say(w === 'kick' ? T('L\'hôte t\'a retiré du salon.') : w === 'full' ? T('Salon complet.') : w === 'ver' ? T('L\'hôte a une autre version du jeu : mettez-vous à jour tous les deux.') : was === 'joining' ? T('Connexion impossible avec l\'hôte (réseau trop fermé ?). Essayez un autre réseau, ou l\'un de vous crée le salon.') : T('L\'hôte a fermé le salon.'), true);
  },
  leave() {
    if (!this.on) return;
    if (this.host) for (const P of this.peers.values()) P.p.send({ t: 'bye', why: 'close' });
    else if (this.hostPeer) this.hostPeer.send({ t: 'quit' });
    this.reset(true); Online.msg = null; if (NetRace.live) NetRace.orphan(Game, true); this.redraw();          // parti en pleine course : l'IA reprend les autres voitures (elles restaient figées sur la piste)
  }
};

/* ---------- horloge commune : l'heure de l'hôte vue d'un invité, par allers-retours (on garde le plus rapide des 12 derniers) ---------- */
const NetClock = {
  off: 0, n: 0, S: [],
  reset() { this.off = 0; this.n = 0; this.S = []; },
  local(h) { return h - this.off; },          // heure de l'hôte → heure d'ici
  ping() { const P = NetRoom.hostPeer; if (P && P.open) P.send({ t: 'cs', a: netNow() }); },
  burst() { for (let i = 0; i < 6; i++) setTimeout(() => this.ping(), i * 120); },
  got(m) {
    const b = netNow(), a = +m.a, h = +m.h; if (!isFinite(a) || !isFinite(h)) return;
    const rtt = b - a; if (rtt < 0 || rtt > 5) return;
    this.S.push({ rtt, off: h - (a + b) / 2 }); if (this.S.length > 12) this.S.shift();
    let best = this.S[0]; for (const x of this.S) if (x.rtt < best.rtt) best = x;
    this.off = best.off; this.n++;
  }
};

/* championnat en ligne : points par clé (« h:id » pour un humain, « a:n° » pour l'IA) */
function champNetTable(C) { return Object.keys(C.pts).map((k) => ({ k, n: C.names[k] || '?', p: C.pts[k], w: C.wins[k] || 0 })).sort((a, b) => b.p - a.p || b.w - a.w); }

/* ---------- salons publics : annoncés dans un canal commun, listés sans y apparaître ----------
   Deux sources, réunies par code de salon : la présence du canal (lente à se propager, mais sûre) et des annonces directes
   (« up » toutes les 5 s et à chaque changement, « down » en fermant), qui arrivent en moins d'une seconde.
   Qui ouvre la liste demande « who » : les hôtes répondent aussitôt. La liste se tient à jour seule tant qu'elle est à l'écran. */
const Lobby = {
  sig: null, watch: null, list: new Map(), bc: new Map(), gone: new Map(), watching: false, _sig: '',
  meta() { const R = NetRoom, nt = R.nextTrack(), user = !!(TRACKS[nt] && TRACKS[nt].user); return { c: R.code, n: netName(), k: R.cfg.cat, f: R.cfg.fun, e: R.cfg.era, t: user ? netTracks(R.cfg.cat)[0] : nt, u: user ? 1 : 0, un: user ? String(TRACKS[nt].name).slice(0, 24) : '', p: R.humans(), m: R.cap(), s: R.st === 'race' ? 'race' : 'lobby', v: NET_VER }; },
  async announce(force) {
    const R = NetRoom; if (!R.on || !R.host || !R.pub) return;
    if (this.sig && !force) { const m = this.meta(); this.sig.track(m); this.shout(m); return; }
    if (this._ann) return; this._ann = true;
    const sig = netSignal(LOBBY_TOPIC, R.self);
    try { await sig.join(this.meta()); } catch (e) { this._ann = false; clearTimeout(this._annRe); this._annRe = setTimeout(() => this.announce(), 5000); return; }
    this._ann = false;
    if (!R.on || !R.pub) { sig.leave(); return; }
    if (this.sig) this.sig.leave(); this.sig = sig;
    sig.on('closed', () => { if (this.sig === sig) { this.sig = null; clearInterval(this._keep); setTimeout(() => this.announce(), 4000); } });
    sig.on('lobby', (p) => { if (p && p.k === 'who' && this.sig === sig) { clearTimeout(this._whoT); this._whoT = setTimeout(() => this.shout(null, true), 30 + Math.random() * 300); } });          // quelqu'un ouvre la liste : on se présente
    this.shout(null, true);
    clearInterval(this._keep); this._keep = setInterval(() => this.shout(null, true), 5000);
  },
  /* annonce directe (au plus une par seconde, la dernière n'est jamais perdue) */
  shout(m, now) {
    const R = NetRoom; if (!this.sig || !R.on || !R.host || !R.pub) return;
    const t = netNow();
    if (!now && t - (this._lastShout || 0) < 0.9) { clearTimeout(this._shT); this._shT = setTimeout(() => this.shout(), 950); return; }
    this._lastShout = t; this.sig.bcast({ k: 'up', id: R.self, m: m || this.meta() });
  },
  unannounce() {
    clearInterval(this._keep); clearTimeout(this._whoT); clearTimeout(this._shT); clearTimeout(this._annRe);
    const s = this.sig; if (!s) return; this.sig = null;
    try { s.bcast({ k: 'down', id: NetRoom.self }); } catch (e) { /* */ }
    setTimeout(() => s.leave(), 200);          // le temps que l'annonce de fermeture parte
  },
  ok(m) { return m && typeof m === 'object' && roomCodeOk(m.c) && m.v === NET_VER && CAT[m.k] && TRACKS[m.t] && typeof m.n === 'string' && m.n.length <= 40 && (!m.un || (typeof m.un === 'string' && m.un.length <= 24)) && Number.isInteger(m.p) && m.p >= 1 && m.p <= ROOM_MAX && Number.isInteger(m.m) && m.m >= 2 && m.m <= ROOM_MAX && (m.s === 'lobby' || m.s === 'race'); },
  /* la liste sert-elle encore ? (écrans Multijoueur et Salons publics, onglet En ligne, partie rapide en recherche) */
  needed() { const G = Game; return !!((G.m2Open && (G.m2Scr === 'multi' || G.m2Scr === 'pubs')) || (G.quickOpen && G.qTab === 'online' && !NetRoom.on) || NetRoom.busy === 'find'); },
  async start() {
    if (this.watch || this.watching || !Online.cfg) return; this.watching = true;
    const sig = netSignal(LOBBY_TOPIC, netId(), true);
    sig.on('join', () => this.refresh()); sig.on('meta', () => this.refresh());
    sig.on('leave', (k) => { this.bc.delete(k); this.refresh(); });
    sig.on('lobby', (p) => this.heard(p));
    sig.on('closed', () => { if (this.watch !== sig) return; this.watch = null; this.refresh(); setTimeout(() => { if (!this.watch && this.needed()) this.start(); }, 2000); });          // coupure : on se reconnecte tant que la liste est à l'écran
    try { await sig.join(null); } catch (e) { this.watching = false; this.refresh(); clearTimeout(this._re); this._re = setTimeout(() => { if (!this.watch && this.needed()) this.start(); }, 5000); return; }
    this.watching = false; this.watch = sig;
    if (!this.needed() && !this._quick) { this.stop(); return; }
    sig.bcast({ k: 'who' });
    this.refresh();
    clearInterval(this._hk); this._hk = setInterval(() => this.house(), 2000); this._idle = 0;
  },
  heard(p) {
    if (!p || typeof p !== 'object' || typeof p.id !== 'string' || !p.id || p.id.length > 64) return;
    if (p.k === 'up' && this.ok(p.m)) { this.gone.delete(p.id); this.bc.set(p.id, { m: p.m, t: netNow() }); this.refresh(); }
    else if (p.k === 'down') { this.bc.delete(p.id); this.gone.set(p.id, netNow()); this.refresh(); }          // fermé ou repassé en privé : retiré tout de suite (la présence suit plus tard)
  },
  /* toutes les 2 s : annonces trop vieilles retirées ; plus personne ne regarde depuis 30 s : on se déconnecte */
  house() {
    const t = netNow();
    for (const [k, e] of this.bc) if (t - e.t > 16) this.bc.delete(k);
    for (const [k, g] of this.gone) if (t - g > 30) this.gone.delete(k);
    if (this.needed()) this._idle = 0; else if (!this._idle) this._idle = t; else if (t - this._idle > 30) { this.stop(); return; }
    this.refresh();
  },
  refresh() {
    const L = new Map(), W = this.watch;
    if (W) for (const [k, m] of W.peers) if (this.ok(m) && !this.gone.has(k)) L.set(m.c, m);
    for (const [k, e] of this.bc) if (!this.gone.has(k)) L.set(e.m.c, e.m);          // l'annonce directe est la plus fraîche
    this.list = new Map([...L].slice(0, 40));
    const sg = JSON.stringify([...this.list.values()]) + (W ? 1 : 0) + (this.watching ? 1 : 0);
    if (sg !== this._sig) { this._sig = sg; if (!NetRoom.on) NetRoom.redraw(); else if (Game.m2Open && Game.m2Scr === 'multi') Game.m2Redraw(); }
  },
  stop() { clearInterval(this._hk); clearTimeout(this._re); if (this.watch) { this.watch.leave(); this.watch = null; } this.list = new Map(); this.bc = new Map(); this.gone = new Map(); this._sig = ''; },
  rooms() { return [...this.list.values()].filter((m) => !NetRoom.on || m.c !== NetRoom.code).sort((a, b) => (a.s === 'lobby' ? 0 : 1) - (b.s === 'lobby' ? 0 : 1) || b.p - a.p); },
  async quick() {
    this._quick = true;
    try { if (!this.watch) { await this.start(); await new Promise((r) => setTimeout(r, 900)); } } finally { this._quick = false; }
    const free = this.rooms().filter((m) => m.s === 'lobby' && m.p < m.m);
    if (free.length) { NetRoom.join(free[0].c); return; }
    NetRoom.create(true);
  }
};

/* ---------- la course en ligne ---------- */
/* départ commun : chacun charge la piste, puis le fait savoir une fois l'image fluide (« ld ») ; quand tout le monde est prêt (40 s au plus),
   l'hôte fixe l'heure du départ sur SON horloge (« go », un peu dans le futur) ; chacun la convertit avec l'horloge commune et lance le décompte
   à cet instant. Jusqu'au feu vert, le décompte suit l'horloge (pas les images) ; ensuite, la course reste calée sur le temps réel :
   une machine qui rame fait plusieurs pas par image au lieu de rouler au ralenti. Le chrono de course part de l'heure du départ commun, pas du
   moment où chacun arrive : un retardataire, ou une machine restée figée, a le même temps de course que les autres (shift). */
const NetRace = {
  live: false, starting: false, t0Ok: false, released: false, myG: 0, tr: new Map(), hum: {}, sendAcc: 0, loadedSent: false, goT: 0, endSent: false, finSent: new Map(), meSent: false, settleDue: false, ended: false, goAt: 0, lock: null,          // settleDue : ta course est finie, le bilan (statistiques, étoiles) attend le classement officiel
  loc(g) { return g === this.myG ? 0 : g === 0 ? this.myG : g; },
  glob(L) { return this.loc(L); },          // (l'échange est symétrique)
  /* départ : même graine, mêmes réglages ; host : la grille est calculée ici puis envoyée */
  begin(G, m) {
    const R0 = NetRoom, host = R0.host, cfg = R0.cfgSan(m.cfg, !host), phase = m.phase === 'qualy' ? 'qualy' : 'race';          // phase : 'qualy' = qualifications synchronisées (salon privé), puis 'race' avec la grille des qualifs
    const hum = {}; for (const k of Object.keys(m.hum || {}).slice(0, ROOM_MAX)) { const g = k | 0; if (g >= 0 && g < 64) hum[g] = { n: netNameSan(m.hum[k].n), paint: netPaintSan(m.hum[k].paint), id: String(m.hum[k].id || '').slice(0, 40), left: m.hum[k].left ? 1 : 0 }; }
    const H = Object.keys(hum).length, myG = clamp(m.you | 0, 0, 63);
    this.cfg = cfg; this._stg = {};          // lue par Starts.mode (départ lancé) et par l'arbitrage des neutralisations
    const q = Save.sanQCfg(Object.assign(Save.QUICK_DEF(), { cat: cfg.cat, track: cfg.uc && !host ? 'usrnet' : netAllTracks(cfg.cat).includes(m.track) ? m.track : cfg.track, laps: cfg.laps, skill: cfg.skill, weather: cfg.weather, sky: cfg.sky, dmg: phase === 'qualy' ? 0 : cfg.dmg, phys: cfg.phys, era: cfg.era,
      field: clamp(H + cfg.ai, 1, catMaxField(cfg.cat)), rules: 'custom', qualy: 0, stages: phase === 'qualy' ? 0 : cfg.yellow, yellow: phase === 'qualy' ? 0 : cfg.yellow, pitmode: 1, pitgame: 0, pen: 0, fail: 0, start: 0, assist: -1, autogas: -1, hint: -1, cu: 0, wear: 0, mstop: 0, tyre: 0, stype: 1, aggr: 0 }));          // neutralisations et manches seulement si l'hôte les a activées (salon privé) ; en qualifications : ni dégâts, ni neutralisation, la séance va au bout
    clearTimeout(this.qTimer);
    Object.assign(this, { live: true, phase, t0Ok: false, released: false, myG, tr: new Map(), hum, sendAcc: 0, loadedSent: false, goT: 0, endSent: false, finSent: new Map(), meSent: false, settleDue: false, ended: false, waitT: 0, left: null, champRes: null, goAt: 0, lock: null, ldN: 0, ldT0: netNow(), lastPre: 0,
      qDur: clamp(+m.qdur || 0, 0, 900), qRef: clamp(+m.qref || 0, 0, 900), qFlagAt: 0, qRows: [], qBest: {}, qRep: {}, qCross: {}, qLapStart: {}, qLapDone: {}, qLeft: new Set(), qDone: false, qGrid: null, qTabT: 0, qBanT: 0, qMyBest: 0,
      qCtx: phase === 'qualy' ? { seed: m.seed | 0, track: m.track, hum, cfg: m.cfg } : null });          // qCtx : de quoi lancer la course si l'hôte part pendant les qualifications
    if (!host) NetClock.burst();          // horloge fraîche juste avant le départ
    R0.st = 'race';
    if (!G._qBak) G._qBak = Save.quick.last;
    Save.quick.last = q; Save.clearOver();
    Flashback && Flashback.reset && Flashback.reset();
    G.hideQuick(); G.endSpecial(); G.setMode('quick'); G.trackOverride = null; G.raceDiscId = null; G.champRun = false; G.qm = null; G.netRun = true; G.netFun = cfg.fun; G._feAtk = phase === 'qualy' ? 3 : cfg.feAtk;          // mode attaque libre en qualifications, plan de l'hôte en course          // même mode attaque pour tout le salon
    G.startRace(m.seed | 0); G.race.state = 'menu'; G.beginRace();
    /* voitures des humains : nom, peinture ; marionnettes */
    for (const k of Object.keys(hum)) {
      const g = +k; if (g === myG) continue;
      const c = G.cars[this.loc(g)]; if (!c || c.absent) continue;
      netApplyPaint(c, hum[g].paint, hum[g].n);
    }
    for (const c of G.cars) {
      c.net = 0; c._ns = null; c._nsOk = false; c._gapEnd = ''; c._meOk = false; c._relais = false; c._muet = 0; c._rlast = 0;
      if (c.absent || c === G.player) continue;
      const g = this.glob(c.idx);
      if (!host || (hum[g] && !hum[g].left)) { c.net = 1; c._ns = {}; this.tr.set(g, new NetTrack()); }          // parti pendant les qualifications : l'IA de l'hôte conduit sa voiture en course
    }
    /* grille : l'IA devant dans son ordre, les humains derrière (tirés au sort) */
    let grid = Array.isArray(m.grid) ? m.grid.map((x) => x | 0) : null;
    if (!grid) {
      const act = G.cars.filter((c) => !c.absent).sort((a, b) => a.rank - b.rank), ais = act.filter((c) => !hum[this.glob(c.idx)]).map((c) => this.glob(c.idx));
      const hs = Object.keys(hum).map(Number), rng = mulberry32(((m.seed | 0) ^ 0x2545f491) >>> 0);
      for (let i = hs.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = hs[i]; hs[i] = hs[j]; hs[j] = t; }
      if (cfg.grid === 1) {          // grille au classement du salon (à la place de qualifications synchronisées) : points du championnat, puis ordre de la dernière course
        const C = NetRoom.champ, last = NetRoom.lastOrd || [];
        const key = (g) => (hum[g] ? 'h:' + hum[g].id : 'a:' + (G.cars[this.loc(g)] || {}).idx);
        grid = ais.concat(hs).sort((a, b) => ((C && C.pts[key(b)]) || 0) - ((C && C.pts[key(a)]) || 0)
          || ((C && C.wins[key(b)]) || 0) - ((C && C.wins[key(a)]) || 0)
          || ((last.indexOf(a) < 0 ? 99 : last.indexOf(a)) - (last.indexOf(b) < 0 ? 99 : last.indexOf(b))));
      } else grid = ais.concat(hs);
    }
    const order = grid.map((g) => G.cars[this.loc(g)]).filter((c) => c && !c.absent);
    for (const c of G.cars) if (!c.absent && !order.includes(c)) order.push(c);
    Rules.regrid(G, order);
    if (phase === 'qualy') {          // séance chronométrée : voitures réparties sur le circuit (tour clair pour chacun), pas d'arrivée
      G.race.laps = 999;
      order.forEach((c, k) => { const s0 = -k * Track.total / Math.max(1, order.length); c.place(s0, 0); c.dist = s0; c.prevS = c.pj.s; c.lapIdx = Math.floor(s0 / Track.total); c.lapStart = 0; c.lapNo = 1; c.vx = c.vz = c.w = 0; if (c.ai) { c.ai.lat = 0; c.ai.baseLat = 0; } });
      G.updateRanking(); try { ChaseCam.snap(); } catch (e) { /* */ }
    }
    for (const c of G.cars) if (c.net) c.ctrl = null;
    if (G.applyPaint) G.applyPaint(); try { if (Look.level >= 0) Look.reapply(G); } catch (e) { /* */ } try { PitPaint.paint(G); } catch (e) { /* */ }
    G.netGrid = grid;
    if (document.hidden) { NetTick.start(); G.setPause(true); }          // onglet déjà caché au lancement : aucune image ne vient, la minuterie prend le relais et l'IA conduit (avant : tout le monde l'attendait 40 s, puis il partait à son retour)
    if (host) Lobby.announce();
    if (phase === 'qualy' && !host && this.qDur) G.toast(T('Qualifications synchronisées : {s} s, le meilleur tour donne la grille', { s: Math.round(this.qDur) }), 4200);
    return grid;
  },
  /* l'hôte lance : chacun reçoit la graine, les réglages, sa place et la grille */
  hostStart(G) {
    const R0 = NetRoom; if (!R0.on || !R0.host || this.live) return;
    const ps = [...R0.peers.values()].filter((P) => P.hi && P.p.open).slice(0, ROOM_MAX - 1);
    if (ps.length + 1 > catMaxField(R0.cfg.cat)) { G.toast(T('Trop de pilotes pour cette catégorie'), 1800); return; }
    /* prévenu avant que l'hôte construise la piste (une à plusieurs secondes) : le bouton « Je suis prêt » se ferme tout de suite chez tous */
    this.ended = false; this.starting = true; R0.st = 'race'; for (const P of R0.peers.values()) P.ready = false; R0.sendRoom();
    const hum = { 0: { n: netName(), paint: netPaint(G), id: R0.self } };
    for (const P of R0.peers.values()) P.g = -1;
    ps.forEach((P, i) => { P.g = i + 1; P.loaded = false; P.me = null; hum[P.g] = { n: P.n, paint: P.paint, id: P.id }; });
    R0.cfg.ai = Math.min(R0.cfg.ai, R0.maxAi());
    if (ps.some((P) => !P.cap) && (R0.cfg.yellow || R0.cfg.start || R0.cfg.laps > 4 || R0.cfg.feAtk)) {          // ancien client dans le salon : on retombe sur le protocole commun
      R0.cfg.yellow = 0; R0.cfg.start = 0; R0.cfg.laps = Math.min(R0.cfg.laps, 4); R0.cfg.feAtk = 0;
      G.toast(T('Un pilote a une ancienne version : neutralisations, départ lancé et 25 % désactivés pour cette course'), 4200); }
    if (ps.some((P) => (P.cap | 0) < 2) && R0.cfg.qualy) {          // client sans les qualifications synchronisées : grille habituelle pour cette course
      R0.cfg.qualy = 0;
      G.toast(T('Un pilote a une ancienne version : qualifications synchronisées désactivées pour cette course'), 4200); }
    let track = R0.cfg.track;
    if (R0.cfg.rounds > 1) {
      if (!R0.champ || R0.champ.r >= R0.champ.tracks.length || R0.champ.n !== R0.cfg.rounds || R0.champ.cat !== R0.cfg.cat) {
        const L = netTracks(R0.cfg.cat), i0 = Math.max(0, L.indexOf(R0.cfg.track)), tracks = [];          // championnat : circuits du jeu (le circuit créé vaut pour la course seule)
        for (let i = 0; i < R0.cfg.rounds; i++) tracks.push(L[(i0 + i) % L.length]);
        R0.champ = { n: R0.cfg.rounds, cat: R0.cfg.cat, tracks, r: 0, pts: {}, names: {}, wins: {} };
      }
      track = R0.champ.tracks[R0.champ.r];
    } else R0.champ = null;
    const seed = (Math.random() * 2147483647) | 0;
    const phase = R0.cfg.qualy && !R0.pub && !R0.cfg.fun && Sport.of(CAT[R0.cfg.cat].disc).quali ? 'qualy' : 'race';
    const base = { t: 'start', seed, cfg: R0.cfg, track, hum, phase };
    let grid = null;
    try { grid = this.begin(G, Object.assign({ you: 0 }, base)); } finally { this.starting = false; }
    if (phase === 'qualy') {          // durée selon le tour de référence du circuit : tour de sortie réparti + tours lancés
      this.qRef = Qualy.reference(G);
      this.qDur = this._qDurForce || clamp(this.qRef * (R0.cfg.qualy === 2 ? 3.3 : 2.3) + 15, 60, 600);          // _qDurForce : banc d'essai seulement
      base.qdur = this.qDur; base.qref = this.qRef;
      G.toast(T('Qualifications synchronisées : {s} s, le meilleur tour donne la grille', { s: Math.round(this.qDur) }), 4200);
    }
    for (const P of ps) P.p.send(Object.assign({ you: P.g, grid }, base));
    this.goT = netNow() + 40;          // au plus 40 s d'attente des retardataires (téléphone lent à charger la piste)
    R0.sendRoom();
  },
  /* fin des qualifications : l'hôte lance la course, même graine et même plateau, grille = classement des qualifs */
  hostRaceAfterQualy(G, grid) {
    const R0 = NetRoom, ctx = this.qCtx; if (!R0.on || !R0.host || !ctx) return;
    const ps = [...R0.peers.values()].filter((P) => P.g > 0 && P.p.open);
    for (const P of ps) { P.loaded = false; P.me = null; }
    const base = { t: 'start', seed: ctx.seed, cfg: R0.cfg, track: ctx.track, hum: ctx.hum, phase: 'race' };
    this.starting = true; R0.st = 'race'; R0.sendRoom();
    try { this.begin(G, Object.assign({ you: 0, grid }, base)); } finally { this.starting = false; }
    for (const P of ps) P.p.send(Object.assign({ you: P.g, grid }, base));
    this.goT = netNow() + 40;
    R0.sendRoom();
  },
  /* hôte : tout le monde a chargé (ou on n'attend plus) → heure du départ, assez loin pour que le message arrive partout avant */
  checkGo() {
    if (!this.live || this.released || this.goAt || !NetRoom.host || !this.loadedSent) return;
    const ps = [...NetRoom.peers.values()].filter((P) => P.g > 0 && P.p.open);
    if (ps.every((P) => P.loaded) || netNow() > this.goT) {
      const worst = ps.reduce((a, P) => Math.max(a, P.ping | 0), 0) / 1000, at = netNow() + clamp(0.5 + worst * 1.5, 0.6, 2.5);
      const qe = this.phase === 'qualy' ? at + Math.max(0, Game.race.goTime - 1) + this.qDur : 0;          // drapeau de fin de séance, sur l'horloge de l'hôte
      for (const P of ps) P.p.send(qe ? { t: 'go', at, qe } : { t: 'go', at });
      this.goAt = at; if (qe) this.qFlagAt = qe;
    }
  },
  /* invité : l'heure du départ, convertie à son horloge (sans mesure d'horloge : tout de suite) */
  go(G, m) {
    if (!this.live || this.released || this.goAt) return;
    const at = +m.at, now = netNow();
    this.goAt = NetClock.n && isFinite(at) ? clamp(NetClock.local(at), now - 3600, now + 5) : now;
    if (this.phase === 'qualy' && isFinite(+m.qe)) this.qFlagAt = NetClock.n ? clamp(NetClock.local(+m.qe), now, now + 1200) : now + this.qDur + 8;
  },
  /* pilotes qui chargent encore (affichés chez l'hôte) */
  waitingFor() { return NetRoom.host ? [...NetRoom.peers.values()].filter((P) => P.g > 0 && P.p.open && !P.loaded).map((P) => P.n) : []; },
  release(G) { if (!this.live || this.released) return; this.released = true; G.flagBanner = null; this.lock = { w: netNow(), s: G.time }; },
  /* le jeu a perdu d secondes sur l'heure commune : le chrono les compte quand même (course, tour et secteur en cours) */
  shift(G, d) {
    G.race.greenTime -= d;
    for (const c of G.cars) if (!c.absent && !c.finished && c.lapIdx >= 0) { c.lapStart -= d; c.secStart -= d; }
  },
  /* positions reçues */
  /* modes fun : ce que fait une voiture (objet lancé, pouvoir, boîte prise, choc reçu) part à tous, avec son numéro global. L'hôte relaie, et n'accepte
     d'un invité que ce qui concerne sa propre voiture, quinze fois par seconde au plus ; seuls des mots connus et des nombres passent */
  fx(e) {
    if (!this.live || !this.released) return; const m = { t: 'fx', k: e.k, g: this.glob(e.c.idx) }; for (const k of ['it', 'id', 'i', 'how']) if (e[k] != null) m[k] = e[k];
    if (NetRoom.host) this.fxAll(m, null); else if (NetRoom.hostPeer && NetRoom.hostPeer.open) NetRoom.hostPeer.send(m);
  },
  fxAll(m, but) { for (const P of NetRoom.peers.values()) if (P !== but && P.g > 0 && P.p.open) P.p.send(m); },
  onFx(P, m) {
    if (!this.live || !Fun.active() || !['u', 'p', 'b', 'x', 'h'].includes(m.k)) return; const g = m.g | 0, c = Game.cars[this.loc(g)]; if (!c || c.absent || !c.net) return;
    const e = { k: m.k, g, it: typeof m.it === 'string' ? m.it.slice(0, 12) : '', id: clamp(m.id | 0, 0, 1 << 20), i: clamp(m.i | 0, 0, 255), how: ['banana', 'proj', 'wave', 'squash', 'bolt', 'block', 'pop', 'coupe', 'fumee', 'herbe', 'tornade', 'geyser', 'caisse', 'rebond', 'blinde'].includes(m.how) ? m.how : 'block' };
    if (P) {          // un invité
      if (g !== P.g || (e.k === 'u' && (e.id >> 12) !== g)) return; const t = netNow(); P.fxN = Math.max(0, (P.fxN || 0) - (t - (P.fxT || t)) * 15) + 1; P.fxT = t; if (P.fxN > 30) return;
      this.fxAll(Object.assign({ t: 'fx' }, e), P);
    }
    Fun.hear(Object.assign(e, { c }));
  },
  onState(P, buf) {
    if (!this.live) return;
    const d = NetCodec.decode(buf); if (!d) return;
    const now = netNow();
    if (NetRoom.host) { if (!P || d.type !== 2) return; for (const s of d.cars) if (s.g === P.g) { const tr = this.tr.get(s.g); if (tr) tr.push(d.t, s, now); } }
    else { if (d.type !== 1) return; for (const s of d.cars) { if (s.g === this.myG) continue; const tr = this.tr.get(s.g); if (tr) tr.push(d.t, s, now); } }
  },
  /* avant chaque pas : position des marionnettes (interpolée), départ commun */
  pre(G, dt) {
    const R = G.race, now = netNow(), pre = R.state === 'grid' || R.state === 'countdown';
    if (!this.released && pre) {
      if (this.goAt && now >= this.goAt) this.release(G);          // l'heure du départ commun est arrivée
      else {
        if (R.state === 'grid') R.t = Math.min(R.t, 1.0);
        /* « chargé » : une douzaine d'images fluides (la première image, qui prépare tout l'affichage, est longue), 10 s au plus */
        this.ldN++; const smooth = this.lastPre && now - this.lastPre < 0.1; this.lastPre = now;
        if (!this.loadedSent && ((this.ldN >= 12 && smooth) || now - this.ldT0 > 10)) { this.loadedSent = true; if (!NetRoom.host && NetRoom.hostPeer) NetRoom.hostPeer.send({ t: 'ld' }); }
        if (NetRoom.host) this.checkGo();
        const w = this.goAt ? [] : this.waitingFor(), txt = w.length && now - this.ldT0 > 4 ? T('EN ATTENTE : {n}', { n: w.slice(0, 3).join(', ') + (w.length > 3 ? '…' : '') }) : T('EN ATTENTE DES PILOTES');
        if (!G.flagBanner || G.flagBanner.net) G.flagBanner = { txt, cls: 'yel', until: G.time + 0.6, net: 1 };
      }
    }
    /* jusqu'au feu vert, le décompte suit l'horloge commune (le pas ajoute dt juste après) */
    if (this.released && this.goAt && pre) R.t = Math.max(1.0, 1.0 + (now - this.goAt) - dt);
    for (const c of G.cars) {
      if (this.relais(G, c, dt) || !c.net || c.absent) continue;
      c.ctrl = null;
      const tr = this.tr.get(this.glob(c.idx)), s = tr ? tr.at(now, NET_DELAY, c._ns) : null; c._nsOk = !!s;
      if (this.ended && tr && now - tr.lastRecv > 1.5) { this.adopt(G, c); continue; }          // course finie, l'autre est retourné au salon : sans ses positions, sa voiture restait figée sur la piste derrière les résultats
      if (s) { const sn = Math.sin(s.th), cs = Math.cos(s.th), vf = s.vx * sn + s.vz * cs; c._aL = clamp((vf - (c._vf0 || 0)) / Math.max(dt, 1e-3), -40, 40); c._vf0 = vf; }
    }
  },
  /* après chaque pas : drapeaux des marionnettes, envoi des positions, arrivées (hôte) */
  post(G, dt) {
    const R = G.race;
    /* feu vert : le chrono part de l'heure commune, même pour qui arrive après */
    if (this.released && this.goAt && !this.t0Ok && R.state === 'green') {
      this.t0Ok = true; const late = Math.max(0, R.t - R.goTime); this.shift(G, late);
      this.lock = { w: this.goAt + R.t - 1, s: G.time };          // le rattrapage repart d'ici : le retard pris pendant les feux est déjà compté (une machine lente le comptait deux fois)
      if (late > 1.5) G.toast(T('La course est partie depuis {s} s : à toi !', { s: Math.round(late) }), 3000);
    }
    for (const c of G.cars) {
      if (!c.net || c.absent || !c._nsOk) continue;
      const f = c._ns.f | 0;
      c.out = !!(f & NetCodec.F_OUT); c.dmg = c._ns.dmg || 0; if (!this.ended && !c._meOk) c.driftPts = c._ns.pts || 0;          // ses dégâts et ses points sont ceux qu'il voit chez lui
      if (f & NetCodec.F_GONE) { if (!c.gone) { c.gone = true; c.group.visible = false; } } else if (c.gone) { c.gone = false; c.group.visible = true; }
    }
    this.sendAcc += dt;
    if (this.sendAcc >= 1 / NET_HZ) {
      this.sendAcc = this.sendAcc % (1 / NET_HZ);
      const now = netNow();
      if (NetRoom.host) {
        const list = G.cars.filter((c) => !c.absent).map((c) => ({ c, g: this.glob(c.idx) })), buf = NetCodec.encode(1, list, now);
        for (const P of NetRoom.peers.values()) if (P.g > 0 && P.p.open) P.p.sendState(buf);
      } else if (NetRoom.hostPeer && NetRoom.hostPeer.open) NetRoom.hostPeer.sendState(NetCodec.encode(2, [{ c: G.player, g: this.myG }], now));
    }
    if (this.phase === 'qualy') { this.qPost(G, dt); return; }          // séance chronométrée : pas d'arrivée, pas de bilan, la grille se joue au meilleur tour
    if (!NetRoom.host && !this.meSent && G.player.finished && !G.derby && NetRoom.hostPeer) { this.meSent = true; NetRoom.hostPeer.send({ t: 'me', ft: G.player.finishTime, pts: Math.round(DriftScore.pts) }); }
    if (NetRoom.host && this.released) {
      this.meApply(G);
      if (!G.derby) for (const c of G.cars) {          // (derby : l'hôte donne tout le classement à la fin)
        const k = c.finishPos + '|' + c.finishTime;
        if (c.absent || !c.finished || this.finSent.get(c.idx) === k) continue;
        this.finSent.set(c.idx, k);
        const msg = { t: 'fin', g: this.glob(c.idx), pos: c.finishPos, ft: isFinite(c.finishTime) ? c.finishTime : 0 };
        for (const P of NetRoom.peers.values()) if (P.g > 0 && P.p.open) P.p.send(msg);
      }
      /* fin automatique : tous les humains arrivés (ou partis) et l'hôte aussi ; 4 s pour les dernières arrivées */
      if (!this.endSent && R.state === 'finished') {
        const done = !G.derby && !this.running(G).length;
        this.waitT = done ? (this.waitT || 0) + dt : 0;
        if (this.waitT > 4 || R.endT > 240) this.hostEnd(G);
      }
    }
  },
  /* pilotes (humains) encore en course */
  running(G) { return Object.keys(this.hum).map((g) => G.cars[this.loc(+g)]).filter((c) => c && !c.absent && !(this.left && this.left.has(c.idx)) && !c.finished && !c.out && !c.derbyOut); },
  /* hôte : chacun arrive à SA montre (toutes partent du même feu vert). Avant, l'hôte comptait l'arrivée des autres quand il la voyait, avec le retard du
     réseau : à l'arrivée au coude à coude, il gagnait toujours. Le temps annoncé est accepté dans la limite de ce retard, puis les arrivées sont remises en ordre */
  meApply(G) {
    let any = false;
    for (const P of NetRoom.peers.values()) {
      const c = P.me && P.g > 0 ? G.cars[this.loc(P.g)] : null; if (!c || !c.finished || c.dsq || c._meOk) continue;
      c._meOk = true; any = true; const seen = c.finishTime;
      c.finishTime = clamp(P.me.ft, seen - NET_DELAY - 0.4 - (P.ping | 0) / 1000, seen + 0.5);
      c.driftPts = Math.min(P.me.pts, Math.round(18 * Math.max(0, c.dist)));          // 18 points par mètre : le plus qu'un dérapage parfait peut donner (driftStep)
    }
    if (any && !G.derby) G.cars.filter((c) => c.finished && !c.absent).sort((a, b) => a.finishTime - b.finishTime).forEach((c, i) => { c.finishPos = i + 1; });
  },
  /* arrivée décidée par l'hôte */
  onFin(G, m) {
    if (!this.live) return;
    const c = G.cars[this.loc(m.g | 0)]; if (!c || c.absent) return;
    const pos = clamp(m.pos | 0, 1, 64);
    if (c === G.player && !c.finished) return;          // le joueur passe la ligne chez lui (le temps de la marionnette est un peu en retard) : la place arrive avec la fin
    c.finished = true; c.finishPos = pos; if (m.ft > 0) c.finishTime = +m.ft;
    G.race.finishCount = Math.max(G.race.finishCount | 0, pos);
  },
  /* fin de course (hôte) : classement final, points du championnat */
  hostEnd(G) {
    if (this.endSent || this.phase === 'qualy') return; this.endSent = true;
    const cut = this.running(G).length > 0, derby = !!G.derby, drift = !!(G.curDisc && G.curDisc.scoring === 'drift'), act = G.cars.filter((c) => !c.absent);
    if (drift) {          // aux points ; qui n'a pas fini est compté au prorata de sa distance, comme hors ligne
      const full = G.race.laps * Track.total; for (const c of act) { if (c === G.player && !c.finished) c.driftPts = Math.round(DriftScore.pts); if (!c.finished) c.driftPts = Math.round((c.driftPts || 0) * clamp(full / Math.max(Track.total * 0.5, c.dist || 0), 1, 3)); }
      act.filter((c) => !c.dsq && !(c.out && !c.finished)).sort((a, b) => b.driftPts - a.driftPts).forEach((c, i) => { c.finished = true; c.finishPos = i + 1; if (!(c.finishTime > 0)) c.finishTime = G.time - G.race.greenTime; });
    }
    G.updateRanking();
    const fin = act.filter((c) => c.finished && !derby).sort((a, b) => a.finishPos - b.finishPos), rest = act.filter((c) => !c.finished || derby).sort((a, b) => a.rank - b.rank);
    const ord = fin.concat(rest), res = ord.map((c, i) => ({ g: this.glob(c.idx), pos: i + 1, out: c.out && !c.finished ? 1 : 0, dsq: c.dsq ? 1 : 0, pts: drift ? c.driftPts | 0 : 0 }));
    NetRoom.lastOrd = ord.map((c) => this.glob(c.idx));          // pour la grille au classement de la course suivante
    const C = NetRoom.champ;
    if (C && C.r < C.tracks.length) {
      const fin2 = ord.filter((c) => !c.dsq && (derby || !(c.out && !c.finished)));          // derby : éliminé n'est pas un abandon, chacun a sa place
      const flC = typeof Weekend !== 'undefined' && Weekend.flPoint(G.curDisc && G.curDisc.id) ? fin2.filter((c) => isFinite(c.bestLap) && c.bestLap > 0).sort((a, b) => a.bestLap - b.bestLap)[0] : null;
      for (const c of ord) {
        const g = this.glob(c.idx), h = this.hum[g], key = h ? 'h:' + h.id : 'a:' + c.idx, k = fin2.indexOf(c) + 1;
        if (c.dsq) { delete C.pts[key]; delete C.wins[key]; delete C.names[key]; continue; }          // disqualifié pour triche : sorti du championnat (15zzz-arbitre.js)
        C.pts[key] = (C.pts[key] || 0) + champPts('f1', k || 99, !k) + (c === flC && k >= 1 && k <= 10 ? 1 : 0); if (k === 1) C.wins[key] = (C.wins[key] || 0) + 1; C.names[key] = h ? h.n : c.name;          // +1 : point du meilleur tour
      }
      C.r++;
    }
    const msg = { t: 'end', cut: cut ? 1 : 0, res, champ: C ? { r: C.r, n: C.tracks.length, table: champNetTable(C).slice(0, 12) } : null };
    for (const P of NetRoom.peers.values()) if (P.g > 0 && P.p.open) P.p.send(msg);
    this.onEnd(G, msg, true);
    NetRoom.sendRoom();          // course finie : ceux qui attendent au salon peuvent se dire prêts
  },
  onEnd(G, m, self) {
    if (!this.live || this.ended) return; this.ended = true;
    const R = G.race;
    if (Array.isArray(m.res)) for (const x of m.res.slice(0, 64)) {
      const c = G.cars[this.loc(x.g | 0)]; if (!c || c.absent) continue;
      if (G.derby) { c.finishPos = clamp(x.pos | 0, 1, 64); if (c === G.player) { c.derbyOut = c.derbyOut || c.out; c.out = c.retired = false; } continue; }          // éliminé, on garde sa place
      if (x.pts > 0) { c.driftPts = x.pts | 0; if (c === G.player) DriftScore.pts = c.driftPts; }
      if (!x.out) { if (!c.finished && !(c.finishTime > 0)) c._gapEnd = G.gapText(c); c.finished = true; c.finishPos = clamp(x.pos | 0, 1, 64); }          // _gapEnd : pas arrivé à la fin de la course, il garde l'écart du moment
    }
    if (G.derby) G.derby.done = true;
    const me = G.player; G.updateRanking();
    if (!self && m.cut && R.state !== 'finished' && !G.derby) {
      R.cut = me.dist < R.laps * Track.total / 2;          // avant la mi-course : le bilan ne compte rien (Game.settleQuick)
      G.toast(T(R.cut ? 'L\'hôte a arrêté la course avant la moitié : elle ne compte pas' : 'L\'hôte a arrêté la course : chacun est classé à sa place du moment'), 4200);
    }
    if (!self && R.state !== 'finished') {          // la course s'arrête (l'hôte l'a finie) : classé à sa place
      if (G.paused) G.setPause(false);
      R.state = 'finished'; R.endT = 0; G.resT = 9;
      G.settle();
      try { G.leavePit(me, false); } catch (e) { /* */ }
      AI.make(me, G.rng, me.pj.lat, false); me.ctrl = (c, dt) => AI.control(c, dt, G);
    }
    if (this.settleDue) { this.settleDue = false; G.settle(); }
    this.champRes = m.champ && Array.isArray(m.champ.table) ? { r: clamp(m.champ.r | 0, 0, 5), n: clamp(m.champ.n | 0, 1, 5), table: m.champ.table.slice(0, 12).map((x) => ({ n: netNameSan(x.n), p: clamp(x.p | 0, 0, 9999), me: x.k === 'h:' + NetRoom.self })) } : null;
    G.updateRanking(); G.resT = 9;
  },
  /* ---------- qualifications synchronisées (salon privé, arbitrées par l'hôte) ----------
     Tout le monde roule en même temps, voitures réparties sur le circuit, horloge commune (go/qe convertis par NetClock).
     L'hôte chronomètre CHAQUE voiture depuis les positions qu'il reçoit (marionnettes) ou simule (lui + IA) : le temps
     auto-déclaré d'un invité (qlap) ne sert que de repli si l'hôte n'a rien vu, borné par le tour de référence.
     Limites de piste : le tour est annulé comme en course (_lapBadDone). Drapeau : un tour commencé avant compte. */
  qClock(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); },
  qRowsSan(rows) { return Array.isArray(rows) ? rows.slice(0, 64).map((r) => [clamp(r && r[0] | 0, 0, 63), clamp(r && r[1] | 0, 0, 900000)]).filter((r, i, a) => a.findIndex((x) => x[0] === r[0]) === i) : []; },
  qStandings(G) {
    const rows = G.cars.filter((c) => !c.absent).map((c) => { const g = this.glob(c.idx), best = this.qBest[g] || this.qRep[g] || 0;
      return { g, ms: c.dsq ? 0 : Math.round(best * 1000), dist: c.dist, dsq: !!c.dsq }; });
    rows.sort((a, b) => (a.dsq - b.dsq) || ((a.ms > 0) === (b.ms > 0) ? (a.ms ? a.ms - b.ms : b.dist - a.dist) : a.ms ? -1 : 1));
    return rows.map((r) => [r.g, r.ms]);
  },
  qSendTab(G, force) {
    const now = netNow(); if (!force && now - this.qTabT < 2) return; this.qTabT = now;
    this.qRows = this.qStandings(G);
    for (const P of NetRoom.peers.values()) if (P.g > 0 && P.p.open) P.p.send({ t: 'qtab', rows: this.qRows });
  },
  qTab(m) { if (this.live && this.phase === 'qualy') this.qRows = this.qRowsSan(m.rows); },
  qEnd(m) {
    if (!this.live || this.phase !== 'qualy') return;
    this.qRows = this.qRowsSan(m.rows); this.qGrid = Array.isArray(m.grid) ? m.grid.slice(0, 64).map((x) => clamp(x | 0, 0, 63)) : this.qRows.map((r) => r[0]);
    this.qDone = true;
    const pos = this.qGrid.indexOf(this.myG) + 1;
    Game.toast(pos ? T('Qualifications terminées : tu pars P{n}. La course arrive…', { n: pos }) : T('Qualifications terminées. La course arrive…'), 5000);
  },
  /* temps déclaré par un invité : accepté seulement plausible et pas meilleur que ce que l'hôte a vu */
  qReport(P, m) {
    if (!this.live || this.phase !== 'qualy' || !(P.g > 0) || this.qLeft.has(P.g)) return;
    const now = netNow(), t = +m.t, ref = this.qRef || 0;
    if (!isFinite(t) || now - (P._qRepT || 0) < 2) return; P._qRepT = now;
    if (ref && (t < ref * 0.72 || t > ref * 3)) return;          // tour impossible pour ce circuit et cette catégorie
    if (this.qBest[P.g] && t < this.qBest[P.g] - 1.5) return;          // l'hôte a vu plus lent : le déclaré ne remplace pas le vu
    if (!this.qRep[P.g] || t < this.qRep[P.g]) { this.qRep[P.g] = t; this.qSendTab(Game, true); }
  },
  qPost(G, dt) {
    const now = netNow(), host = NetRoom.host, ref = this.qRef || 0;
    /* voitures d'ici : jamais de panne sèche ni d'épave définitive pendant la séance (réparée sur place, tour en cours perdu) */
    for (const c of G.cars) {
      if (c.absent || c.net) continue;
      if (typeof Phys !== 'undefined' && Phys.fuel) c.fuel = Math.max(c.fuel, FUEL.tank * 0.4);
      if ((c.out || c.gone) && !c.dsq && this.released) {
        c.out = false; c.retired = false; c.gone = false; c.group.visible = true; c.resetDamage();
        c.place(c.pj.s, clamp(c.pj.lat, -Track.HW + 1, Track.HW - 1)); c.prevS = c.pj.s; c.vx = c.vz = c.w = 0;
        if (c === G.player && now - (this._qFixT || 0) > 10) { this._qFixT = now; G.toast(T('Voiture réparée : tu repars, ton meilleur temps tient toujours'), 3000); }
      }
    }
    if (!this.released || G.race.state !== 'green') return;
    let changed = false;
    for (const c of G.cars) {
      if (c.absent) continue;
      const g = this.glob(c.idx), idx = Math.floor(c.dist / Track.total), prev = this.qCross[g];
      if (prev && idx > prev.idx) {          // passage de la ligne, instant interpolé entre deux pas
        const tc = clamp(now - dt * (c.dist - idx * Track.total) / Math.max(1e-6, c.dist - prev.dist), now - dt, now), lapStart = this.qLapStart[g];
        if (lapStart && (!this.qFlagAt || lapStart < this.qFlagAt) && !c.dsq && !this.qLeft.has(g)) {
          const lap = tc - lapStart, bad = !!c._lapBadDone;
          if (!bad && lap > 5 && (!ref || (lap > ref * 0.7 && lap < ref * 3))) {
            if (host) { if (!this.qBest[g] || lap < this.qBest[g]) { this.qBest[g] = lap; changed = true; } }
            else if (c === G.player && (!this.qMyBest || lap < this.qMyBest)) {
              this.qMyBest = lap;
              if (NetRoom.hostPeer && NetRoom.hostPeer.open) NetRoom.hostPeer.send({ t: 'qlap', t: lap });
              G.toast(T('Tour {t} : ton meilleur des qualifications', { t: fmtTime(lap) }), 2600);
            } else if (c === G.player) G.toast(T('Tour {t}', { t: fmtTime(lap) }), 1800);
          } else if (!host && c === G.player && bad && lap > 5) G.toast(T('Tour annulé : limites de piste ({t})', { t: fmtTime(lap) }), 2600);
          if (this.qFlagAt && tc > this.qFlagAt) this.qLapDone[g] = 1;
        }
        this.qLapStart[g] = tc;
      }
      this.qCross[g] = { idx, dist: c.dist };
    }
    if (host) this.qSendTab(G, changed);
    /* bandeau : temps restant, ta place, ton meilleur tour */
    if (now - this.qBanT > 0.5) {
      this.qBanT = now;
      const rows = host ? this.qRows : this.qRows, pos = rows.findIndex((r) => r[0] === this.myG) + 1;
      const mine = host ? this.qBest[0] || this.qRep[0] || 0 : this.qMyBest || ((rows.find((r) => r[0] === this.myG) || [])[1] || 0) / 1000;
      const left = this.qFlagAt ? this.qFlagAt - now : this.qDur;
      const txt = this.qDone ? T('QUALIFS TERMINÉES · TU PARS P{n}', { n: (this.qGrid || []).indexOf(this.myG) + 1 || '?' })
        : left <= 0 ? T('QUALIFS · DERNIER TOUR') + (pos ? ' · P' + pos : '')
        : T('QUALIFS · {t}', { t: this.qClock(left) }) + (pos ? ' · P' + pos : '') + (mine ? ' · ' + fmtTime(mine) : '');
      G.flagBanner = { txt, cls: 'fin', until: G.time + 0.7, net: 1 };
    }
    /* hôte : drapeau tombé et plus aucun tour commencé avant en cours (ou délai de grâce écoulé) → grille, puis course */
    if (host && !this.qDone && this.qFlagAt && now > this.qFlagAt) {
      const grace = (ref || 60) * 0.7 + 10;
      const running = G.cars.some((c) => { if (c.absent || c.dsq) return false; const g = this.glob(c.idx);
        return this.qLapStart[g] && this.qLapStart[g] < this.qFlagAt && !this.qLapDone[g] && !this.qLeft.has(g) && !c.out; });
      if (!running || now > this.qFlagAt + grace) this.qFinish(G);
    }
  },
  qFinish(G) {
    if (this.qDone) return; this.qDone = true;
    this.qRows = this.qStandings(G); this.qGrid = this.qRows.map((r) => r[0]);
    const pos = this.qGrid.indexOf(0) + 1;
    G.toast(T('Qualifications terminées : tu pars P{n}. La course arrive…', { n: pos }), 5000);
    for (const P of NetRoom.peers.values()) if (P.g > 0 && P.p.open) P.p.send({ t: 'qend', rows: this.qRows, grid: this.qGrid });
    const grid = this.qGrid.slice();
    this.qTimer = setTimeout(() => { if (this.live && this.phase === 'qualy' && NetRoom.on && NetRoom.host) this.hostRaceAfterQualy(Game, grid); }, 6000);
  },
  /* un humain part pendant la course : l'IA prend sa voiture (chez l'hôte) */
  humanLeft(P) {
    if (!this.live || !NetRoom.host || !(P.g > 0)) return;
    const G = Game, c = G.cars[this.loc(P.g)]; if (!c || c.absent || (!c.net && !c._relais)) return;
    if (this.phase === 'qualy') { this.qLeft.add(P.g); if (this.qCtx && this.qCtx.hum[P.g]) this.qCtx.hum[P.g].left = 1; }          // son temps tient, l'IA conduit sa voiture en course ; plus aucun tour compté pour lui
    (this.left || (this.left = new Set())).add(c.idx);
    this.adopt(G, c);
    G.toast(T('L\'IA reprend la voiture de {n}', { n: P.n }), 2200);
    P.g = -1; this.checkGo();          // plus rien à lui envoyer de cette course
  },
  /* plus de positions (hôte disparu, réseau coupé, onglet mort) : l'IA conduit la voiture tout de suite, en attendant que la liaison revienne ou soit
     déclarée perdue. Avant : sa voiture restait figée en pleine piste une quinzaine de secondes. Le silence est compté en temps de jeu vécu ici (une
     machine qui vient elle-même de se figer ne prend pas ses amis pour des disparus). En qualifications, l'hôte ne fait rouler personne à la place d'un
     autre : il chronomètre. Vrai : la voiture est conduite par l'IA */
  relais(G, c, dt) {
    if ((!c.net && !c._relais) || c.absent) return false;
    const tr = this.tr.get(this.glob(c.idx)); if (!tr || !tr.lastRecv || c.gone) return false;
    if (c._rlast !== tr.lastRecv) {          // des nouvelles
      c._rlast = tr.lastRecv; c._muet = 0;
      if (c._relais) { c._relais = false; c.net = 1; c._ns = {}; c.ctrl = null; }
      return false;
    }
    c._muet = (c._muet || 0) + dt;
    if (!c._relais && c._muet > NET_MUET && this.released && !this.ended && G.race.state === 'green' && !(NetRoom.host && this.phase === 'qualy')) { this.adopt(G, c); c._relais = true; }
    return !!c._relais;
  },
  /* une marionnette confiée à l'IA d'ici */
  adopt(G, c) { c._relais = false; c.net = 0; c._ns = null; AI.make(c, G.rng, c.pj.lat, false); c.ctrl = (cc, dt) => AI.control(cc, dt, G); },
  /* l'hôte est parti pendant la course : l'IA reprend toutes les marionnettes, la course se finit ici */
  orphan(G, quiet) {
    clearTimeout(this.qTimer);
    if (this.phase === 'qualy' && this.qCtx && !quiet) {
      const ctx = this.qCtx, seen = new Set(), grid = [];
      for (const g of (this.qGrid || this.qRows.map((r) => r[0]))) if (!seen.has(g)) { seen.add(g); grid.push(g); }
      for (const c of G.cars.filter((x) => !x.absent).sort((a, b) => b.dist - a.dist)) { const g = this.glob(c.idx); if (!seen.has(g)) { seen.add(g); grid.push(g); } }
      const myG = this.myG;
      this.begin(G, { seed: ctx.seed, cfg: ctx.cfg, track: ctx.track, hum: ctx.hum, you: myG, grid, phase: 'race' });
      for (const c of G.cars) if (c.net && !c.absent) this.adopt(G, c);
      this.loadedSent = true; this.goAt = netNow() + 1.5;
      G.toast(T('L\'hôte s\'est déconnecté pendant les qualifications : la course part sur la grille des qualifs, contre l\'IA.'), 4600);
      return;
    }
    for (const c of G.cars) if (c.net && !c.absent) this.adopt(G, c);
    this.released = true; this.ended = true; this.tr = new Map(); this.lock = null; if (this.settleDue) { this.settleDue = false; G.settle(); }
    if (!quiet) G.toast(T('L\'hôte s\'est déconnecté : l\'IA reprend les voitures, la course continue.'), 3600);
  },
  /* fin de la course chez soi (retour au salon ou au menu) */
  stop(G) {
    if (!this.live) return;
    const R0 = NetRoom;
    clearTimeout(this.qTimer);
    if (R0.on && R0.host && this.phase === 'qualy') { for (const P of R0.peers.values()) if (P.g > 0 && P.p.open) P.p.send({ t: 'qabort' }); }          // séance annulée par l'hôte : retour au salon chez les invités
    else if (R0.on && R0.host && !this.endSent && G.race.state !== 'menu') this.hostEnd(G);
    if (R0.on && !R0.host && R0.hostPeer && !this.ended) R0.hostPeer.send({ t: 'quit' });
    if (this.settleDue) { this.settleDue = false; this.ended = true; G.settle(); this.ended = false; }          // parti avant la fin : le bilan garde ta place à l'arrivée
    for (const c of G.cars) { if (c.net) { c.net = 0; c._ns = null; c.ctrl = (cc, dt) => AI.control(cc, dt, G); } }
    Object.assign(this, { live: false, phase: 'race', qCtx: null, released: false, tr: new Map(), left: null, goAt: 0, lock: null });
    G.netRun = false; G.runPaused = false; NetTick.stop(); try { Podium.end(); } catch (e) { /* */ }
    if (G._qBak) { Save.quick.last = G._qBak; G._qBak = null; }
    if (R0.on) { if (R0.host || this.ended) R0.st = 'lobby'; if (R0.host) R0.sendRoom(); }          // invité parti avant la fin : la course court toujours, il attend la suivante
  }
};

/* ---------- onglet caché pendant une course en ligne : la simulation continue (minuterie d'un Worker, pas freinée en arrière-plan) ---------- */
const NetTick = {
  w: null,
  start() {
    if (this.w) return;
    try {
      const src = 'let i=0;onmessage=(e)=>{clearInterval(i);if(e.data>0)i=setInterval(()=>postMessage(0),e.data);};';
      this.w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      this.w.onmessage = () => { if (!document.hidden || !NetRace.live) return; try { Game.update(0.05); } catch (e) { console.error(e); } };
      this.w.postMessage(50);
    } catch (e) { this.w = null; }
  },
  stop() { if (this.w) { try { this.w.terminate(); } catch (e) { /* */ } this.w = null; } }
};
document.addEventListener('visibilitychange', () => { if (document.hidden && NetRace.live) NetTick.start(); else NetTick.stop(); });

/* ---------- écrans ---------- */
Object.assign(Game, {
  netRun: false, netFun: 0, runPaused: false,
  /* onglet « En ligne », hors salon : créer, rejoindre, salons publics, partie rapide */
  netEntry() {
    const R0 = NetRoom, b = (id, txt, alt) => this.olBtn(id, txt, alt), busy = R0.busy;
    let h = '<p class="olp">' + T('Crée un salon et donne son code à tes amis, ou entre le leur. L\'hôte choisit la course ; l\'IA complète le plateau.') + '</p>';
    h += '<div class="olrow">' + (busy === 'create' ? '<div class="chip on">…</div>' : b('olnew', T('Créer un salon'))) + '<input id="olRoom" class="qinput olmono olroomin" maxlength="8" autocomplete="off" spellcheck="false" placeholder="CODE" value="' + escH(R0.draft || '') + '" aria-label="' + T('Code du salon') + '">' + (busy === 'join' ? '<div class="chip on">…</div>' : b('oljoin', T('Rejoindre'), 1)) + '</div>';
    const rooms = Lobby.rooms();
    let pub = '<div class="qh">' + T('Salons publics') + '<span class="olref" data-q="olpubref" role="button" aria-label="' + T('Actualiser') + '">↻</span></div>';
    if (!Lobby.watch && Lobby.watching) pub += '<div class="qnote">' + T('Recherche des salons…') + '</div>';
    else if (!rooms.length) pub += '<div class="qnote">' + T('Aucun salon public pour l\'instant. La partie rapide en ouvre un, où d\'autres pourront te rejoindre.') + '</div>';
    else pub += '<div class="oltab olpub">' + rooms.slice(0, 12).map((m) => '<div><em>' + m.p + '/' + m.m + '</em><span>' + escH(m.n) + ' · ' + escH(netCatName(m.k, m.f, m.e)) + ' · ' + (m.u ? escH(typeof netFilter === 'function' ? netFilter(String(m.un || '')) : m.un) + ' (' + T('circuit créé') + ')' : escH(T(TRACKS[m.t].name))) + '</span><b>' + (m.s === 'race' ? T('en course') : '') + '</b>' + (m.s === 'lobby' && m.p < m.m ? '<span class="chip olgh" data-q="olpubj:' + m.c + '" role="button">' + T('Rejoindre') + '</span>' : '<span></span>') + '</div>').join('') + '</div>';
    pub += '<div class="qchips">' + b('olquick', T('Partie rapide')) + b('olnewp', T('Créer un salon public'), 1) + '</div>';
    if (Online.cfg && !Lobby.watch && !Lobby.watching) setTimeout(() => Lobby.start(), 0);
    return this.qSection(T('Course entre amis'), h) + '<div class="qsec">' + pub + '</div>';
  },
  /* le salon */
  roomView() {
    const R0 = NetRoom, host = R0.host, c = R0.cfg;
    if (R0.st === 'joining' || !c) {
      const L = '<div class="qsec"><div class="qh">' + T('Salon {c}', { c: R0.code }) + '</div><div class="qnote">' + T('Connexion à l\'hôte…') + '</div><div class="qchips">' + this.olBtn('olleave', T('Annuler'), 1) + '</div></div>';
      return [(Online.msg ? '<div class="olmsg' + (Online.msg.bad ? ' bad' : '') + '">' + escH(Online.msg.t) + '</div>' : '') + L, ''];
    }
    const note = Online.msg ? '<div class="olmsg' + (Online.msg.bad ? ' bad' : '') + '" role="status">' + escH(Online.msg.t) + '</div>' : '';
    let L = note + '<div class="qsec olroom"><div class="qh">' + T('Salon') + ' <span class="olcodeb olmono" id="olRoomCode">' + R0.code + '</span></div>' +
      '<div class="qchips">' + this.olBtn('olcopyc', T('Copier le code'), 1) + (host ? this.qChips('olpub', [[0, T('Privé')], [1, T('Public')]], R0.pub ? 1 : 0) : '') + '</div>' +
      '<div class="qnote">' + (host ? T('Donne ce code à tes amis : ils l\'entrent dans « Rejoindre ». Jusqu\'à {n} pilotes.', { n: ROOM_MAX }) : R0.st === 'race' ? T('Une course est en cours : tu entreras dans la suivante.') : T('L\'hôte choisit la course et la lance.')) + '</div></div>';
    const pl = R0.list.length ? R0.list : [{ id: R0.self, n: netName(), h: 1, r: 1, ping: 0 }];
    L += this.qSection(T('Pilotes ({n}/{m})', { n: pl.length, m: ROOM_MAX }), '<div class="oltab olpl">' + pl.map((x) => '<div class="' + (x.id === R0.self ? 'me' : '') + '"><em>' + (x.h ? '♛' : '') + '</em><span>' + escH(x.n) + (x.id === R0.self ? ' (' + T('toi') + ')' : '') + '</span><b>' + (x.h ? T('hôte') : x.r ? T('prêt') : T('pas prêt')) + (x.ping ? ' · ' + x.ping + ' ms' : '') + '</b>' +
      (host && !x.h ? '<span class="chip olgh" data-q="olkick:' + escH(x.id) + '" role="button" title="' + T('Retirer du salon') + '">✕</span>' : '<span></span>') + '</div>').join('') + '</div>');
    const C = R0.host ? (R0.champ ? { tracks: R0.champ.tracks, r: R0.champ.r, table: champNetTable(R0.champ).map((x) => ({ n: x.n, p: x.p, me: x.k === 'h:' + R0.self })) } : null) : R0.champ;
    if (C && C.table && C.table.length) {
      L += this.qSection(T('Championnat · après {a} manche(s) sur {b}', { a: C.r, b: C.tracks.length }), '<div class="chtab">' + C.table.slice(0, 12).map((x, i) => '<div class="' + (x.me ? 'me' : '') + '"><em>' + (i + 1) + '</em><span>' + escH(x.n) + '</span><small></small><b>' + x.p + '</b></div>').join('') + '</div>' +
        '<div class="qnote">' + (C.r >= C.tracks.length ? T('Championnat terminé.') : T('Manche suivante : {t}', { t: T(TRACKS[C.tracks[C.r]].name) })) + '</div>');
    }
    const k = CAT[c.cat], D = DISC[k.disc], W = SETTINGS.find((s) => s.key === 'weather'), DM = SETTINGS.find((s) => s.key === 'dmg'), mx = R0.maxAi(c), nCars = Math.min(catMaxField(c.cat), pl.length + Math.min(c.ai, mx));
    if (host) {
      L += this.qSection(T('Catégorie'), '<div class="qcats">' + this.qCats({ cat: c.cat }).replace(/data-q="cat:/g, 'data-q="olcat:') + '</div>');
      if (Epoques.has(c.cat)) L += this.qSection(T(Epoques.kinds(c.cat) ? 'Kart' : 'Époque'), Epoques.cards(c.cat, c.era, 'olera') + Epoques.card(c.cat, c.era));          // l'hôte choisit, tout le monde roule avec la même
      L += this.qSection(T('Circuit'), '<div class="qtracks">' + netAllTracks(c.cat).map((id) => '<div class="qtrk' + (c.track === id ? ' on' : '') + '" data-q="oltrk:' + id + '" role="button">' + trackSvg(id) + '<span>' + escH(T(TRACKS[id].name)) + (TRACKS[id].user ? ' (' + T('créé') + ')' : '') + '</span></div>').join('') + '</div>' +
        (netUserTracks(c.cat).length ? '<div class="qnote">' + T('Tes circuits créés sont proposables ici : leur définition est envoyée aux invités (course seule ; un championnat enchaîne les circuits du jeu).') + '</div>' : ''));
      L += '<div class="qrow3">' + (netLaps(c) ? this.qSection(T('Durée'), this.qChips('ollaps', SETTINGS.find((s) => s.key === 'laps').opts.map((o, i) => [i, T(o)]).slice(0, 6), c.laps)) : '') +          // jusqu'à 25 %
        this.qSection(T('Adversaires (IA)'), this.qChips('olai', NET_AI.filter((n) => n <= mx).concat(mx > 0 && !NET_AI.includes(mx) ? [mx] : []).map((n) => [n, String(n)]), Math.min(c.ai, mx))) +
        this.qSection(T('Niveau des adversaires') + ' <b id="olSkillV">' + c.skill + ' · ' + skillName(c.skill) + '</b>', '<input type="range" id="olSkill" class="qrange" min="0" max="100" step="1" value="' + c.skill + '" aria-label="' + T('Niveau des adversaires') + '">') + '</div>';
      L += '<div class="qadv on"><div class="srow"><div class="sl"><b>' + T('Format') + '</b></div>' + this.qChips('olrounds', NET_ROUNDS.map(([v, n]) => [v, T(n)]), c.rounds) + '</div>' +
        '<div class="srow"><div class="sl"><b>' + T('Météo') + '</b></div>' + this.qChips('olwx', W.opts.map((o, i) => [i, T(o)]), c.weather) + '</div>' +
        '<div class="srow"><div class="sl"><b>' + T('Heure') + '</b></div>' + this.qChips('olsky', QUICK_SKIES.map(([v, n]) => [v, T(n)]), c.sky) + '</div>' +
        '<div class="srow"><div class="sl"><b>' + T('Dégâts') + '</b></div>' + this.qChips('oldmg', DM.opts.map((o, i) => [i, T(o)]), c.dmg) + '</div>' +
        '<div class="srow"><div class="sl"><b>' + T('Mode de conduite') + '</b></div>' + this.qChips('olphys', PHYS_MODES.map((m, i) => [i, T(m.name)]), c.phys) + '</div>' +
        '<div class="srow"><div class="sl"><b>' + T('Grille de départ') + '</b></div>' + this.qChips('olgrid', [[0, T('Tirage')], [1, T('Classement du salon')]], c.grid) + '</div>' +
        '<div class="srow"><div class="sl"><b>' + T('Départ') + '</b></div>' + this.qChips('olstart', [[0, T('Arrêté')], [1, T('Lancé sur ovale')]], c.start) + '</div>' +
        (!Sport.of(CAT[c.cat].disc).yellow || c.fun ? ''
          : R0.pub ? '<div class="qnote">' + T('Neutralisations et manches : salon privé seulement.') + '</div>'
          : '<div class="srow"><div class="sl"><b>' + T('Neutralisations et manches') + '</b></div>' + this.qChips('olyel', [[0, T('Non')], [1, T('Oui, arbitrées par l\'hôte')]], c.yellow) + '</div>') +
        (R0.pub || c.fun || !Sport.of(CAT[c.cat].disc).quali ? '' : '<div class="srow"><div class="sl"><b>' + T('Qualifications synchronisées') + '</b></div>' + this.qChips('olqualy', [[0, T('Non')], [1, T('Courtes')], [2, T('Normales')]], c.qualy || 0) + '</div>') +
        (D.energy && D.atk !== false ? '<div class="srow"><div class="sl"><b>' + T('Mode attaque') + '</b></div>' + this.qChips('olfeatk', SETTINGS.find((s) => s.key === 'feAtk').opts.map((o, i) => [i, T(o)]), c.feAtk) + '</div>' : '') + '</div>';
    } else {
      L += this.qSection(T('La course'), '<div class="qtags"><span>' + escH(netCatName(c.cat, c.fun, c.era)) + '</span><span>' + escH(T(TRACKS[c.track].name)) + '</span><span>' + escH(netDur(c)) + '</span><span>' + T('{n} IA', { n: Math.min(c.ai, mx) }) + '</span><span>' + T(W.opts[c.weather]) + '</span><span>' + T((QUICK_SKIES.find((s) => s[0] === c.sky) || QUICK_SKIES[0])[1]) + '</span><span>' + T(PHYS_MODES[c.phys].name) + '</span>' + (c.rounds > 1 ? '<span>' + T('Championnat · {n} manches', { n: c.rounds }) + '</span>' : '') + (c.grid ? '<span>' + T('Grille au classement du salon') + '</span>' : '') + (c.start ? '<span>' + T('Départ lancé sur ovale') + '</span>' : '') + (c.yellow ? '<span>' + T('Neutralisations et manches') + '</span>' : '') + (c.qualy ? '<span>' + T('Qualifications synchronisées') + '</span>' : '') + '</div>');
    }
    const trk = C && C.r < C.tracks.length ? C.tracks[C.r] : c.track, rdy = pl.filter((x) => x.h || x.r).length;
    const R = '<div class="qprev">' + trackSvg(trk, 'trk big') + '</div><div class="qpname">' + escH(T(TRACKS[trk].name)) + '</div><div class="qpsub">' + escH(T('{k} · {n} voitures · {d}', { k: netCatName(c.cat, c.fun, c.era), n: nCars, d: netDur(c) })) + '</div>' +
      '<div class="qliv">' + carArt(this) + '<span>' + T('Ta livrée · #{n}', { n: this.root.meta.paint.num }) + '</span><div class="chip" data-q="paint" role="button">' + T('Modifier') + '</div></div>' +
      (host ? '<div class="qnote">' + T('{r} sur {n} prêts. La course part pour tout le monde.', { r: rdy, n: pl.length }) + '</div><div class="btn qgo" data-q="go" role="button">' + (R0.st === 'race' ? T('COURSE EN COURS') : C && C.r > 0 && C.r < C.tracks.length ? T('MANCHE SUIVANTE') : T('LANCER LA COURSE')) + ' <small>(' + T('Entrée') + ')</small></div>'
        : '<div class="btn qgo' + (R0.ready ? ' alt' : '') + '" data-q="go" role="button">' + (R0.ready ? T('PRÊT ✓') : T('JE SUIS PRÊT')) + ' <small>(' + T('Entrée') + ')</small></div>') +
      '<div class="qchips">' + this.olBtn('olleave', host ? T('Fermer le salon') : T('Quitter le salon'), 1) + '</div>';
    return [L, R];
  }
});

Online.parts.push({
  order: 10,
  take(G) { return NetRoom.on ? G.roomView() : null; },
  L(G) { return G.netEntry(); },
  R(G) { return '<div class="qnote">' + T('Course entre amis : jusqu\'à {n} pilotes, l\'IA complète la grille. Championnat en 3 ou 5 manches.', { n: ROOM_MAX }) + '</div><div class="btn qgo" data-q="go" role="button">' + T('CRÉER UN SALON') + ' <small>(' + T('Entrée') + ')</small></div>'; },
  go(G) {
    const R0 = NetRoom;
    if (!R0.on) { R0.create(false); return true; }
    if (R0.host) { if (R0.st !== 'race') { NetRace.hostStart(G); } return true; }
    if (R0.locked()) return true;
    R0.ready = !R0.ready; if (R0.hostPeer) R0.hostPeer.send({ t: 'rdy', r: R0.ready ? 1 : 0 }); R0.redraw(); return true;
  },
  act(G, k, v) {
    const R0 = NetRoom, c = R0.cfg;
    if (k === 'olnew' || k === 'olnewp') { R0.create(k === 'olnewp'); return true; }
    if (k === 'oljoin') { R0.join(G.olVal('olRoom')); return true; }
    if (k === 'olpubj') { R0.join(v); return true; }
    if (k === 'olquick') { Lobby.quick(); return true; }
    if (k === 'olpubref') { Lobby.stop(); Lobby.start(); R0.redraw(); return true; }
    if (k === 'olleave') { R0.leave(); return true; }
    if (k === 'olcopyc') {
      const ok = () => G.toast(T('Code du salon copié : {c}', { c: R0.code }), 1800), ko = () => G.toast(T('Code du salon : {c}', { c: R0.code }), 2600);
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(R0.code).then(ok, ko); else ko(); } catch (e) { ko(); }
      return true;
    }
    if (!R0.on || !R0.host || !c) return false;
    if (k === 'olkick') {
      const x = R0.list.find((p) => String(p.id) === String(v)), who = x ? x.n : T('Pilote');
      if (G._kickAsk !== v || performance.now() - (G._kickAskT || 0) > 5000) { G._kickAsk = v; G._kickAskT = performance.now(); G.toast(T('Retirer {n} du salon ? Touche encore ✕ pour confirmer.', { n: who }), 3600); return true; }
      G._kickAsk = null; R0.kick(v); return true;
    }
    if (k === 'olpub') { R0.pub = +v === 1; if (R0.pub && R0.cfg) { R0.cfg.yellow = 0; R0.cfg.qualy = 0; } if (R0.pub) Lobby.announce(); else Lobby.unannounce(); R0.sendRoom(); return true; }          // neutralisations : salon privé seulement
    if (R0.st === 'race') return true;
    if (k === 'olcat') { if (!CAT[v] || !catFree(CAT[v])) return true; if (catMaxField(v) < R0.humans()) { G.toast(T('Trop de pilotes pour cette catégorie'), 1800); return true; } c.cat = v; c.era = Epoques.has(v) ? Epoques.clean(v, c.era) : ''; if (!netAllTracks(v).includes(c.track)) c.track = netTracks(v)[0]; c.ai = Math.min(c.ai, R0.maxAi()); R0.champ = null; }
    else if (k === 'olera') { c.era = Epoques.clean(c.cat, v); R0.champ = null; }
    else if (k === 'oltrk') { if (!netAllTracks(c.cat).includes(v)) return true; c.track = v; R0.champ = null; }
    else if (k === 'ollaps') c.laps = clamp(+v | 0, 0, 5);
    else if (k === 'olai') c.ai = clamp(+v | 0, 0, R0.maxAi());
    else if (k === 'olwx') c.weather = +v | 0;
    else if (k === 'olsky') { if (QUICK_SKIES.some((s) => s[0] === v)) c.sky = v; }
    else if (k === 'oldmg') c.dmg = +v | 0;
    else if (k === 'olphys') c.phys = +v | 0;
    else if (k === 'olrounds') { c.rounds = NET_ROUNDS.some((r) => r[0] === +v) ? +v : 1; R0.champ = null; }
    else if (k === 'olgrid') c.grid = clamp(+v | 0, 0, 1);
    else if (k === 'olstart') c.start = clamp(+v | 0, 0, 1);
    else if (k === 'olyel') c.yellow = R0.pub ? 0 : clamp(+v | 0, 0, 1);
    else if (k === 'olqualy') c.qualy = R0.pub ? 0 : clamp(+v | 0, 0, 2);
    else if (k === 'olfeatk') c.feAtk = clamp(+v | 0, 0, 3);
    else return false;
    R0.cfg = R0.cfgSan(c); R0.sendRoom(); return true;
  }
});
Online.enter.olRoom = 'oljoin';

/* ---------- branchements ---------- */
{
  const G = Game;
  /* niveau de l'IA du salon (curseur) */
  $('quick').addEventListener('input', (e) => { if (e.target.id === 'olRoom') { NetRoom.draft = e.target.value; return; } if (e.target.id !== 'olSkill' || !NetRoom.cfg) return; NetRoom.cfg.skill = clamp(+e.target.value | 0, 0, 100); const b = $('olSkillV'); if (b) b.textContent = NetRoom.cfg.skill + ' · ' + skillName(NetRoom.cfg.skill); });
  $('quick').addEventListener('change', (e) => { if (e.target.id === 'olSkill' && NetRoom.on && NetRoom.host) NetRoom.sendRoom(); });
  /* course en ligne : le temps de course suit le temps réel (une machine lente fait plusieurs pas par image, 4 au plus ; au-delà d'une demi-seconde de retard, la voiture ne rattrape pas le reste, mais le chrono le compte) */
  const gu = G.update;
  G.update = function (dt) {
    gu.call(this, dt);
    const N = NetRace, L = N.lock;
    if (!N.live || !L || this._netCU || Flashback.on || Replay.on.v) return;
    let lag = (netNow() - L.w) - (this.time - L.s);
    { const lost = lag > 0.5 ? lag - 0.5 : lag < -0.5 ? lag + 0.5 : 0; if (lost) { L.w += lost; lag -= lost; if (N.t0Ok) N.shift(this, lost); } }
    this._netCU = true;
    try { for (let k = 0; k < 4 && lag > 0.02 && N.lock === L; k++) { const h = Math.min(0.05, lag), t0 = this.time; this.frameStep(h); if (this.time === t0) break; lag -= this.time - t0; } } finally { this._netCU = false; }
  };
  /* pas : marionnettes avant, envoi après */
  const ss = G.simStep;
  G.simStep = function (dt) { const on = NetRace.live && !Replay.on.v; if (on) NetRace.pre(this, dt); ss.call(this, dt); if (on) NetRace.post(this, dt); };
  const st0 = stepCar;
  stepCar = function (car, h) {
    if (!car.net) return st0(car, h);
    const s = car._ns;
    if (!car._nsOk || !s) { car.vx = car.vz = car.w = 0; return; }          // pas encore de nouvelles : elle attend sur place
    car.x = s.x; car.z = s.z; car.th = s.th; car.vx = s.vx; car.vz = s.vz; car.w = s.w; car.steer = s.steer; car.thr = s.thr; car.brk = s.brk;
    const sn = Math.sin(car.th), cs = Math.cos(car.th), vf = car.vx * sn + car.vz * cs;
    car.vf = vf; car.vl = car.vx * cs - car.vz * sn; car.aLat = vf * car.w; car.aLong = car._aL || 0;
    Track.project(car.x, car.z, car.pj, car.pj.s);
    car.surface = Track.surfaceAt(car.pj.lat);
  };
  /* le bilan d'une course en ligne (statistiques, trophées, étoiles) attend le classement officiel de l'hôte : avant, il gardait la place vue en passant la
     ligne, et l'écran pouvait dire « VICTOIRE ! » et « Arrivée 2e / 2 » en même temps */
  const stl = G.settle;
  G.settle = function () {
    const N = NetRace; if (!N.live || N.ended) return stl.apply(this, arguments);
    N.settleDue = true; const rg = $('resGains'); if (rg) { rg._h = ''; rg.innerHTML = ''; }
  };
  const gtx = G.gapText; G.gapText = function (c) { return this.netRun && c._gapEnd && !c.dsq ? c._gapEnd : gtx.apply(this, arguments); };
  /* une marionnette n'abandonne pas chez soi (c'est l'autre bout qui décide), pas de dépanneuse */
  const co = G.carOut; G.carOut = function (c) { if (c && c.net) return; return co.apply(this, arguments); };
  const tw = G.tow; G.tow = function (c) { if (c && c.net) return; return tw.apply(this, arguments); };
  /* départ arrêté commun (feux au même moment pour tous) */
  const sm = Starts.mode; Starts.mode = function (Gm) { if (Gm && Gm.netRun) return NetRace.phase !== 'qualy' && NetRace.cfg && NetRace.cfg.start === 1 && typeof Drs !== 'undefined' && Drs.oval() ? 'rolling' : 'grid'; return sm.apply(this, arguments); };          // départ lancé sur ovale si l'hôte l'a choisi, arrêté sinon
  /* neutralisations et manches en salon privé : l'hôte arbitre, les invités appliquent son arbitrage (messages optionnels cau/stg ;
     un invité signale son accident par inc, l'hôte vérifie l'état de sa voiture avant de neutraliser) */
  const cau0 = Rules.caution;
  Rules.caution = function (Gm, why) {
    if (Gm.netRun && NetRace.live && NetRace.cfg && NetRace.cfg.yellow) {
      if (!NetRoom.host && why === 'crash' && !NetRace._fromHost) { if (NetRoom.hostPeer) NetRoom.hostPeer.send({ t: 'inc' }); return; }
      if (NetRoom.host && (why === 'crash' || why === 'stage')) for (const P of NetRoom.peers.values()) if (P.g > 0 && P.p.open) P.p.send({ t: 'cau', why });
    }
    return cau0.call(this, Gm, why);
  };
  const stg0 = Rules.stageEnd;
  Rules.stageEnd = function (Gm, k) {
    if (Gm.netRun && NetRace.live && NetRace.cfg && NetRace.cfg.yellow) {
      if (!NetRoom.host && !NetRace._fromHost) return;          // la fin de manche vient de l'hôte
      if (NetRoom.host) for (const P of NetRoom.peers.values()) if (P.g > 0 && P.p.open) P.p.send({ t: 'stg', k });
    }
    return stg0.call(this, Gm, k);
  };
  /* pause : la course continue, l'IA conduit */
  const sp = G.setPause;
  G.setPause = function (p) {
    sp.call(this, p);
    if (!NetRace.live) { this.runPaused = false; return; }
    this.runPaused = !!p; const pl = this.player;
    if (p && pl && pl.ctrl === this.playerCtrl && !pl.finished && !pl.out) { AI.make(pl, this.rng, pl.pj.lat, false); pl.ctrl = (c, dt) => AI.control(c, dt, this); pl._netAI = 1; this.toast(T('Course en ligne : la course continue, l\'IA conduit pendant la pause'), 2600); }
    else if (!p && pl && pl._netAI) { pl._netAI = 0; if (!pl.finished && !pl.out && !pl.pit) { pl.ctrl = this.playerCtrl; pl.ai = null; } }
  };
  /* fin de course : retour au salon */
  const rb = G.resultsBack;
  G.resultsBack = function () {
    if (!this.netRun) return rb.apply(this, arguments);
    $('results').classList.remove('on'); NetRace.stop(this); this.race.state = 'menu';
    this.showQuick('online');
  };
  const oa = G.onAgain;
  G.onAgain = function () { if (!this.netRun) return oa.apply(this, arguments); return this.resultsBack(); };
  /* quitter la course autrement (menu pause, accueil) : on s'arrête proprement */
  const smd = G.setMode;
  G.setMode = function () { if (NetRace.live && !NetRace._beginning) NetRace.stop(this); return smd.apply(this, arguments); };
  const nb = NetRace.begin;
  NetRace.begin = function (Gm, m) { this._beginning = true; try { return nb.call(this, Gm, m); } finally { this._beginning = false; } };
  const st = G.showTitle;
  if (st) G.showTitle = function () { if (NetRace.live) NetRace.stop(this); return st.apply(this, arguments); };
  /* écran Course rapide fermé : plus besoin de la liste des salons publics */
  const hq = G.hideQuick;
  G.hideQuick = function () { const r = hq.apply(this, arguments); if (!NetRoom.on) Lobby.stop(); return r; };
  /* résultats : championnat en ligne */
  const dr = G.drawResults;
  G.drawResults = function () {
    const r = dr.apply(this, arguments);
    if (!this.netRun) return r;
    try {
      const at = $('againTxt'); if (at) at.textContent = T('RETOUR AU SALON');
      const p = this.player;
      if (NetRace.live && !NetRace.ended && !p.dsq && !p.out) { $('resTitle').textContent = T('ARRIVÉE'); $('resSub').textContent = T('Place provisoire : {r}', { r: ord(p.rank) }); }          // tant que les autres roulent, rien n'est officiel
      const rg = $('resGains'); if (!rg) return r;
      const C = NetRace.champRes, wait = NetRoom.on && !NetRace.ended;
      let h = wait ? '<div class="note">' + (NetRoom.host ? T('Les autres pilotes finissent leur course…') : T('En attente de l\'arrivée des autres pilotes…')) + '</div>' : '';
      if (C) h += '<h3>' + T('CHAMPIONNAT EN LIGNE · MANCHE {a}/{b}', { a: C.r, b: C.n }) + '</h3>' + C.table.slice(0, 8).map((x, i) => '<div class="g' + (x.me ? ' me' : '') + '"><span>' + (i + 1) + '. ' + escH(x.n) + '</span><em>' + x.p + '</em></div>').join('');
      let box = rg.querySelector('.olx');
      if (!h) { if (box) box.remove(); return r; }
      if (!box || box._h !== h) { if (box) box.remove(); rg.insertAdjacentHTML('beforeend', '<div class="olx"></div>'); box = rg.querySelector('.olx'); box.innerHTML = h; box._h = h; }
    } catch (e) { /* affichage seulement */ }
    return r;
  };
  /* la page se ferme : on prévient */
  window.addEventListener('pagehide', () => { if (NetRoom.on) NetRoom.leave(); });
}

Object.assign(I18N.en, {
  'Place provisoire : {r}': 'Provisional place: {r}', 'L\'hôte a arrêté la course avant la moitié : elle ne compte pas': 'The host stopped the race before half distance: it does not count', 'L\'hôte a arrêté la course : chacun est classé à sa place du moment': 'The host stopped the race: everyone is classified where they were', 'Score de drift : {p} points': 'Drift score: {p} points',
  'Pilote': 'Driver', 'Pas de flashback en course en ligne': 'No flashback in an online race',
  'Course seule': 'Single race', 'Championnat · 3 manches': 'Championship · 3 rounds', 'Championnat · 5 manches': 'Championship · 5 rounds',
  'Connexion au serveur de salons impossible : réessaie plus tard.': 'Cannot reach the room server: try again later.',
  '{n} rejoint le salon': '{n} joined the room', '{n} a quitté le salon': '{n} left the room', 'Code de salon invalide : 8 lettres ou chiffres (les anciens codes de 6 marchent aussi).': 'Invalid room code: 8 letters or digits (old 6-character codes still work).',
  'Salon introuvable : vérifie le code.': 'Room not found: check the code.', 'Tu es dans le salon {c}': 'You are in room {c}',
  'L\'hôte t\'a retiré du salon.': 'The host removed you from the room.', 'Salon complet.': 'Room full.',
  'L\'hôte a une autre version du jeu : mettez-vous à jour tous les deux.': 'The host has another version of the game: both of you should update.',
  'Connexion impossible avec l\'hôte (réseau trop fermé ?). Essayez un autre réseau, ou l\'un de vous crée le salon.': 'Cannot connect to the host (network too strict?). Try another network, or let the other one create the room.',
  'L\'hôte a fermé le salon.': 'The host closed the room.', 'EN ATTENTE DES PILOTES': 'WAITING FOR DRIVERS', 'EN ATTENTE : {n}': 'WAITING FOR: {n}', 'L\'IA reprend la voiture de {n}': 'AI takes over {n}\'s car',
  'L\'hôte s\'est déconnecté : l\'IA reprend les voitures, la course continue.': 'The host disconnected: AI takes over the cars, the race goes on.',
  'Crée un salon et donne son code à tes amis, ou entre le leur. L\'hôte choisit la course ; l\'IA complète le plateau.': 'Create a room and give its code to your friends, or enter theirs. The host picks the race; AI fills the field.',
  'Créer un salon': 'Create a room', 'Code du salon': 'Room code', 'Rejoindre': 'Join', 'Salons publics': 'Public rooms', 'Recherche des salons…': 'Looking for rooms…',
  'Aucun salon public pour l\'instant. La partie rapide en ouvre un, où d\'autres pourront te rejoindre.': 'No public room right now. Quick match opens one that others can join.',
  'en course': 'racing', 'Partie rapide': 'Quick match', 'Créer un salon public': 'Create a public room', 'Course entre amis': 'Race with friends',
  'Salon {c}': 'Room {c}', 'Connexion à l\'hôte…': 'Connecting to the host…', 'Salon': 'Room', 'Copier le code': 'Copy the code', 'Privé': 'Private', 'Public': 'Public',
  'Donne ce code à tes amis : ils l\'entrent dans « Rejoindre ». Jusqu\'à {n} pilotes.': 'Give this code to your friends: they enter it in “Join”. Up to {n} drivers.',
  'circuit créé': 'created track', 'créé': 'created', 'circuit créé par l\'hôte': 'track created by the host',
  'Tes circuits créés sont proposables ici : leur définition est envoyée aux invités (course seule ; un championnat enchaîne les circuits du jeu).': 'Your created tracks can be offered here: their definition is sent to guests (single race; a championship runs the game tracks).',
  'Une course est en cours : tu entreras dans la suivante.': 'A race is running: you will enter the next one.', 'L\'hôte choisit la course et la lance.': 'The host picks the race and starts it.',
  'Pilotes ({n}/{m})': 'Drivers ({n}/{m})', 'toi': 'you', 'hôte': 'host', 'prêt': 'ready', 'pas prêt': 'not ready', 'Retirer du salon': 'Remove from the room',
  'Championnat · après {a} manche(s) sur {b}': 'Championship · after {a} of {b} round(s)', 'Championnat terminé.': 'Championship over.', 'Manche suivante : {t}': 'Next round: {t}',
  'Adversaires (IA)': 'Opponents (AI)', 'Niveau de l\'IA': 'AI level', 'Format': 'Format', 'La course': 'The race', '{n} IA': '{n} AI', 'Championnat · {n} manches': 'Championship · {n} rounds',
  '{k} · {n} voitures · {d}': '{k} · {n} cars · {d}', '{r} sur {n} prêts. La course part pour tout le monde.': '{r} of {n} ready. The race starts for everyone.',
  'COURSE EN COURS': 'RACE RUNNING', 'MANCHE SUIVANTE': 'NEXT ROUND', 'LANCER LA COURSE': 'START THE RACE', 'PRÊT ✓': 'READY ✓', 'JE SUIS PRÊT': 'I\'M READY',
  'Fermer le salon': 'Close the room', 'Quitter le salon': 'Leave the room',
  'Course entre amis : jusqu\'à {n} pilotes, l\'IA complète la grille. Championnat en 3 ou 5 manches.': 'Race with friends: up to {n} drivers, AI fills the grid. Championship over 3 or 5 rounds.',
  'CRÉER UN SALON': 'CREATE A ROOM', 'Code du salon copié : {c}': 'Room code copied: {c}', 'Code du salon : {c}': 'Room code: {c}', 'Trop de pilotes pour cette catégorie': 'Too many drivers for this category',
  'Course en ligne : la course continue, l\'IA conduit pendant la pause': 'Online race: the race goes on, AI drives during the pause',
  'RETOUR AU SALON': 'BACK TO THE ROOM', 'Les autres pilotes finissent leur course…': 'The other drivers are finishing their race…', 'En attente de l\'arrivée des autres pilotes…': 'Waiting for the other drivers to finish…',
  'CHAMPIONNAT EN LIGNE · MANCHE {a}/{b}': 'ONLINE CHAMPIONSHIP · ROUND {a}/{b}', 'Le salon {c} part sans toi : tu étais en course': 'Room {c} starts without you: you were racing'
});

Object.assign(I18N.en, {
  'Qualifications synchronisées': 'Synchronised qualifying', 'Courtes': 'Short', 'Normales': 'Normal',
  'Qualifications synchronisées : {s} s, le meilleur tour donne la grille': 'Synchronised qualifying: {s} s, best lap sets the grid',
  'Un pilote a une ancienne version : qualifications synchronisées désactivées pour cette course': 'A driver has an older version: synchronised qualifying is off for this race',
  'Tour {t} : ton meilleur des qualifications': 'Lap {t}: your best of qualifying', 'Tour {t}': 'Lap {t}',
  'Tour annulé : limites de piste ({t})': 'Lap deleted: track limits ({t})',
  'Voiture réparée : tu repars, ton meilleur temps tient toujours': 'Car repaired: back out you go, your best time still stands',
  'Qualifications terminées : tu pars P{n}. La course arrive…': 'Qualifying over: you start P{n}. The race is coming…',
  'Qualifications terminées. La course arrive…': 'Qualifying over. The race is coming…',
  'QUALIFS · {t}': 'QUALIFYING · {t}', 'QUALIFS · DERNIER TOUR': 'QUALIFYING · LAST LAP', 'QUALIFS TERMINÉES · TU PARS P{n}': 'QUALIFYING OVER · YOU START P{n}',
  'L\'hôte s\'est déconnecté pendant les qualifications : la course part sur la grille des qualifs, contre l\'IA.': 'The host disconnected during qualifying: the race starts on the qualifying grid, against the AI.',
  'L\'hôte a annulé les qualifications : retour au salon': 'The host cancelled qualifying: back to the room',
  'Retirer {n} du salon ? Touche encore ✕ pour confirmer.': 'Remove {n} from the room? Tap ✕ again to confirm.',
  'Retirer le fantôme de {n} ? Touche encore × pour confirmer.': 'Remove {n}\'s ghost? Tap × again to confirm.',
  'Fantôme retiré': 'Ghost removed', 'Emplacement : {d} m': 'Pit box: {d} m', 'tour': 'lap', 'tours': 'laps'
});          // B19/B44/B49

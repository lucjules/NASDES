'use strict';
/* =====================================================================================================================
   COMPTES, AMIS ET MESSAGES : les écrans du joueur en ligne (refonte des menus, 1/2).

   - Trois façons de jouer : un COMPTE (pseudo + mot de passe, sans e-mail : la partie suit sur tous les appareils),
     INVITÉ (un pseudo gardé sur l'appareil ; sa partie n'est pas envoyée, mais en course en ligne son pseudo, ses messages et son adresse IP sont visibles des autres joueurs du salon),
     ou l'ancien PILOTE EN LIGNE (code personnel, étape 1) qui devient un compte en ajoutant un mot de passe.
   - Un compte a un CODE DE SECOURS (16 caractères, montré une seule fois) : il rend le compte si le mot de passe est oublié.
   - Chaque appareil connecté a son propre jeton (Online.me.s) ; se déconnecter n'oublie que celui-ci.
   - Amis : demande par pseudo ; présence (en ligne, dans un salon, en course) envoyée toutes les minutes ;
     messages : invitations dans un salon, demandes d'ami, « X a battu ton temps ».
   Base : supabase/ovalia-2-comptes.sql. Écrans : un seul calque (#m2) dessiné à la demande, M2S[nom] = { render, act, back }.
   ===================================================================================================================== */
Object.assign(ONLINE_ERR, {
  login: 'Pseudo ou mot de passe incorrect.', locked: 'Trop d\'essais : réessaie dans 15 minutes.',
  pass: 'Mot de passe : de 10 à 72 caractères (les anciens mots de passe de 6 caractères restent valables pour se connecter).', 'pass-wrong': 'Mot de passe incorrect.', 'pass-twice': 'Les deux mots de passe ne sont pas les mêmes.',
  'has-pass': 'Ce pilote a déjà un mot de passe : connecte-toi.', 'no-pass': 'Ce pilote n\'a pas encore de mot de passe.',
  rescue: 'Pseudo ou code de secours incorrect.', 'need-pass': 'Un compte se supprime avec son mot de passe.',
  'no-player': 'Aucun pilote ne porte ce pseudo.', self: 'C\'est ton propre pseudo !', 'friends-full': 'Tu as déjà 200 amis.',
  'not-friend': 'Vous n\'êtes pas (encore) amis.', room: 'Ce salon n\'existe plus.'
});

/* ---------- le compte (en plus du pilote en ligne de 15zzs-enligne.js) ---------- */
Object.assign(Online, {
  GKEY: 'ovalia.guest.v1', guest: null,
  loadGuest() {
    this.guest = null;
    try { const o = JSON.parse(localStorage.getItem(this.GKEY) || 'null'); const n = o && this.cleanName(o.name); if (n) this.guest = { name: n }; } catch (e) { this.guest = null; }
    return this.guest;
  },
  setGuest(name) {
    const n = name == null ? null : this.cleanName(name); if (name != null && (!n || (typeof netFilter === 'function' && netFilter(n) !== n))) throw this.err('name');
    this.guest = n ? { name: n } : null;
    try { if (n) localStorage.setItem(this.GKEY, JSON.stringify({ name: n })); else localStorage.removeItem(this.GKEY); } catch (e) { /* pour cette visite */ }
    return this.guest;
  },
  store() {
    try {
      if (this.me) { const m = this.me; localStorage.setItem(this.KEY, JSON.stringify({ s: m.s, id: m.id, name: m.name, auto: m.auto, rev: m.rev, at: m.at, acc: m.acc ? 1 : 0 })); }
      else localStorage.removeItem(this.KEY);
    } catch (e) { /* stockage bloqué : le pilote vaut pour cette visite */ }
  },
  passOk(p) { return typeof p === 'string' && p.length >= 6 && p.length <= 72; },          // connexion : les anciens mots de passe courts marchent encore
  passOkNew(p) { return typeof p === 'string' && p.length >= 10 && p.length <= 72; },       // nouveau mot de passe : 10 caractères au moins
  displayName() { return (this.me && this.me.name) || (this.guest && this.guest.name) || T('Invité'); },
  initials(n) { const w = String(n || '?').trim().split(/[\s._'-]+/).filter(Boolean); return ((w[0] || '?')[0] + (w[1] ? w[1][0] : (w[0] || '').slice(1, 2))).toUpperCase(); },
  fmtRescue(c) { return String(c || '').match(/.{1,4}/g).join('-'); },
  /* appel qui peut répondre { err } (un essai raté est compté : la base ne peut pas lever d'erreur sans l'annuler) */
  async call(fn, args) { const r = await this.rpc(fn, args); if (r && typeof r === 'object' && !Array.isArray(r) && r.err) throw this.err(String(r.err)); return r; },
  meFrom(s, r) {
    /* envoi automatique : le choix déjà fait sur cet appareil pour ce compte est gardé ;
       un nouveau contexte part à Non (opt-in explicite). Les comptes déjà en Oui ne changent pas. */
    let auto = 0;
    try { const old = JSON.parse(localStorage.getItem('ovalia.online.me') || 'null'); if (old && String(old.id) === String(r.id) && old.auto) auto = 1; } catch (e) {}
    this.me = { s, id: String(r.id), name: String(r.name), acc: r.acc ? 1 : 0, auto, rev: 0, at: 0, pushT: 0 }; this.store(); return this.me;
  },
  async nameFree(n) { const c = this.cleanName(n); if (!c) return null; return !!(await this.rpc('ovalia_name_free', { p_name: c })); },
  async signup(name, pass, keep) {
    const n = this.cleanName(name); if (!n) throw this.err('name'); if (!this.passOkNew(pass)) throw this.err('pass');
    if (this.me && this.me.acc) throw this.err('has-pass');
    const s = this.me ? this.me.s : this.newSecret();
    const r = await this.call('ovalia_account_create', { p_secret: s, p_name: n, p_pass: pass });
    const was = this.me; this.meFrom(s, r); if (was) { this.me.rev = was.rev; this.me.at = was.at; }
    this.me.acc = 1; this.me.auto = keep ? 1 : 0; this.store(); this.setGuest(null);          // automatique seulement si la case était cochée
    return r;
  },
  async login(name, pass) {
    const n = String(name || '').trim(); if (!n) throw this.err('login'); if (!this.passOk(pass)) throw this.err('login');
    const s = this.newSecret(), r = await this.call('ovalia_login', { p_secret: s, p_name: n, p_pass: pass });
    this.meFrom(s, r); this.setGuest(null); return r;
  },
  async rescueIn(name, code, pass) {
    if (!this.passOkNew(pass)) throw this.err('pass');
    const s = this.newSecret(), r = await this.call('ovalia_rescue', { p_secret: s, p_name: String(name || '').trim(), p_code: String(code || ''), p_pass: pass });
    this.meFrom(s, r); this.setGuest(null); return r;
  },
  async logout() {
    const m = this.me; if (!m) return;
    try { await this.rpc('ovalia_logout', { p_secret: m.s }, 6000); } catch (e) { /* le jeton reste en base, inutilisable sans l'appareil */ }
    this.me = null; this.store(); this.setGuest(m.name);
  },
  async passSet(old, nw) { if (!this.passOkNew(nw)) throw this.err('pass'); return this.call('ovalia_pass_set', { p_secret: this.me.s, p_old: old, p_new: nw }); },
  async rescueNew(pass) { const r = await this.call('ovalia_rescue_new', { p_secret: this.me.s, p_pass: pass }); return r.rescue; },
  async del(pass) { const n = this.me.name; await this.call('ovalia_account_delete', { p_secret: this.me.s, p_pass: pass }); this.me = null; this.store(); this.setGuest(n); }
});
{
  const ld = Online.load;
  Online.load = function () {
    const m = ld.call(this);
    if (m) { let o = null; try { o = JSON.parse(localStorage.getItem(this.KEY) || 'null'); } catch (e) { o = null; } m.acc = o && o.acc ? 1 : 0; }
    return m;
  };
  const rs = Online.restore;
  Online.restore = async function (code) { const r = await rs.call(this, code); this.me.acc = r && r.acc ? 1 : 0; this.store(); return r; };
}
Online.load(); Online.loadGuest();

/* ---------- présence, amis, messages ---------- */
const Social = {
  news: { unread: 0, req: 0, on: 0, inv: [] }, friends: null, inbox: null, fErr: null, iErr: null, busy: false, gone: new Set(), _t: 0,
  status(G) {
    if (NetRoom.on) return ['room', NetRoom.code];
    if (G.race && G.race.state && G.race.state !== 'menu' && !G.overlayOpen()) return ['race', null];
    if (G.careersOpen || G.quickOpen || G.hubOpen) return ['solo', null];
    return ['menu', null];
  },
  start() {
    if (this._t || !Online.cfg) return;
    this._t = setInterval(() => this.ping(), 60000);
    setTimeout(() => this.ping(), 2500);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.ping(); });
  },
  invisible() { try { return localStorage.getItem('ovalia.invisible.v1') === '1'; } catch (e) { return false; } },
  setInvisible(on) {
    try { if (on) localStorage.setItem('ovalia.invisible.v1', '1'); else localStorage.removeItem('ovalia.invisible.v1'); } catch (e) { /* pour cette visite */ }
    if (on) {
      /* effacer la présence déjà publiée (statut, salon) : fonction fournie dans le SQL de
         modération ; tant qu'elle n'est pas appliquée, l'ancienne présence expire seule. */
      try { if (Online.me && Online.rpc) Online.rpc('ovalia_presence_clear', { p_secret: Online.me.s }).catch(() => {}); } catch (e) {}
    } else this.ping(true);
  },
  async ping(force) {
    /* mode invisible : on n'envoie plus la présence (les amis voient « hors ligne ») ; en échange, plus
       d'invitations ni de nouvelles en direct. Le ping forcé des écrans de compte respecte aussi ce choix. */
    if (this.invisible()) return;
    if (!Online.ready() || this.busy || (document.hidden && !force)) return;
    this.busy = true;
    try {
      const [st, room] = this.status(Game);
      const r = await Online.rpc('ovalia_ping', { p_secret: Online.me.s, p_st: st, p_room: room }, 8000);
      if (r && typeof r === 'object') { this.news = { unread: r.unread | 0, req: r.req | 0, on: r.on | 0, inv: Array.isArray(r.inv) ? r.inv.slice(0, 5) : [] }; this.shown(Game); }
    } catch (e) {
      if (e && e.code === 'unknown' && Online.me && Online.me.acc) { const n = Online.me.name; Online.me = null; Online.store(); Online.setGuest(n); Game.toast(T('Tu as été déconnecté : reconnecte-toi.'), 3000); Game.m2Redraw(); Game.homeBar(); }
    } finally { this.busy = false; }
  },
  /* nouvelles reçues : pastilles de l'accueil, invitation à l'écran */
  shown(G) {
    G.homeBar(); if (G.m2Open && (G.m2Scr === 'friends' || G.m2Scr === 'multi')) this.loadFriends(G);          // relit la liste puis redessine : un ami qui se connecte pendant qu'on la regarde passe en ligne tout seul
    const inv = this.news.inv.find((x) => x && !(typeof netBlocked === 'function' && netBlocked(x.n)) && !this.gone.has(x.id) && x.d && roomCodeOk(x.d.c) && !(NetRoom.on && NetRoom.code === x.d.c));
    if (!inv) { this.invHide(); return; }
    const [st] = this.status(G);
    if (st === 'race') { if (!this._raceToast || this._raceToast !== inv.id) { this._raceToast = inv.id; G.toast(T('{n} t\'invite dans son salon : réponds après la course', { n: inv.n }), 3000); } return; }
    this.invShow(G, inv);
  },
  invText(x) { const d = x.d || {}, k = CAT[d.k] ? T(CAT[d.k].name) : '', t = TRACKS[d.t] ? T(TRACKS[d.t].name) : ''; return [k, t].filter(Boolean).join(' · '); },
  invShow(G, x) {
    let b = $('invBar');
    if (!b) {
      b = document.createElement('div'); b.id = 'invBar'; b.setAttribute('role', 'alert'); document.body.appendChild(b);
      b.addEventListener('pointerdown', (e) => { const c = e.target.closest ? e.target.closest('[data-inv]') : null; if (!c) return; e.preventDefault(); e.stopPropagation(); this.invAct(Game, c.dataset.inv); });
    }
    if (b._id === x.id && b.classList.contains('on')) return;
    b._id = x.id; b._x = x;
    const sub = this.invText(x);
    b.innerHTML = '<span class="ava" aria-hidden="true">' + escH(Online.initials(x.n)) + '</span><span class="it"><b>' + escH(T('{n} t\'invite dans son salon', { n: x.n })) + '</b>' + (sub ? '<small>' + escH(sub) + '</small>' : '') + '</span>' +
      '<span class="chip on" data-inv="go" role="button">' + T('Rejoindre') + '</span><span class="chip" data-inv="no" role="button">' + T('Plus tard') + '</span>';
    b.classList.add('on');
  },
  invHide() { const b = $('invBar'); if (b) b.classList.remove('on'); },
  invAct(G, a) {
    const b = $('invBar'), x = b && b._x; if (!x) return;
    this.gone.add(x.id); this.invHide();
    if (a === 'go') G.joinRoom(x.d.c);
  },
  async loadFriends(G) {
    if (!Online.ready()) return;
    try { const r = await Online.rpc('ovalia_friends', { p_secret: Online.me.s }); this.friends = Array.isArray(r) ? r : []; this.fErr = null; }
    catch (e) { this.fErr = e; }
    G.m2Redraw();
  },
  async loadInbox(G) {
    if (!Online.ready()) return;
    try { const r = await Online.rpc('ovalia_inbox_get', { p_secret: Online.me.s }); this.inbox = Array.isArray(r) ? r : []; this.iErr = null; this.news.unread = 0; G.homeBar(); }
    catch (e) { this.iErr = e; }
    G.m2Redraw();
  },
  online() { return (this.friends || []).filter((f) => f.k === 'ok' && f.on); },
  where(f) {
    if (f.k === 'in') return T('Veut être ton ami');
    if (f.k === 'out') return T('Demande envoyée');
    if (!f.on) { const t = Date.parse(f.seen); return t ? T('Hors ligne · vu {w}', { w: Online.when(t) }) : T('Hors ligne'); }
    if (f.s === 'room') return f.room ? T('Dans le salon {c}', { c: f.room }) : T('Dans un salon');
    if (f.s === 'race') return T('En course');
    if (f.s === 'solo') return T('Joue en solo');
    return T('Dans les menus');
  }
};

/* ---------- le calque des écrans (#m2) ---------- */
const M2S = {};
const M2 = { msg: null, busy: '', ask: '', data: {} };
const m2Back = () => '<div class="back" data-m="back" role="button" aria-label="' + T('Retour') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></div>';
const m2Head = (title, extra) => '<div class="scrhead">' + m2Back() + '<h2>' + escH(title) + '</h2>' + (extra || '') + '</div>';
const m2Btn = (k, txt, cls) => { const b = M2.busy === k; return '<div class="chip' + (cls ? ' ' + cls : '') + (M2.busy && !b ? ' dim' : '') + '" data-m="' + k + '" role="button">' + (b ? '…' : txt) + '</div>'; };
const m2Big = (k, txt, cls) => { const b = M2.busy === k; return '<div class="btn m2go' + (cls ? ' ' + cls : '') + (M2.busy && !b ? ' dim' : '') + '" data-m="' + k + '" role="button">' + (b ? '…' : txt) + '</div>'; };
const m2Note = () => (M2.msg ? '<div class="olmsg' + (M2.msg.bad ? ' bad' : '') + '" role="status">' + escH(M2.msg.t) + '</div>' : '');
const m2In = (id, label, o) => { o = o || {}; const pw = o.type === 'password', shown = pw && M2.shown && M2.shown[id]; return '<label class="m2f" for="' + id + '"><span>' + escH(label) + '</span>' + (pw ? '<span class="m2pw">' : '') + '<input id="' + id + '" class="m2in' + (o.mono ? ' olmono' : '') + '" type="' + (shown ? 'text' : (o.type || 'text')) + '" maxlength="' + (o.max || 20) + '" autocomplete="' + (o.ac || 'off') + '" spellcheck="false"' + (o.ph ? ' placeholder="' + escH(o.ph) + '"' : '') + (o.v != null ? ' value="' + escH(o.v) + '"' : '') + (o.enter ? ' data-enter="' + o.enter + '"' : '') + '>' + (pw ? '<span class="m2eye' + (shown ? ' on' : '') + '" data-m="eye:' + id + '" role="button" aria-label="' + T(shown ? 'Cacher le mot de passe' : 'Afficher le mot de passe') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' + (shown ? '' : '<path d="M4 4l16 16"/>') + '</svg></span></span>' : '') + (o.hint != null ? '<em class="m2hint" id="' + id + 'H">' + o.hint + '</em>' : '') + '</label>'; };
const m2Ava = (n, on) => '<span class="ava' + (on ? ' on' : '') + '" aria-hidden="true">' + escH(Online.initials(n)) + (on ? '<i></i>' : '') + '</span>';
const m2Val = (id) => { const e = $(id); return e ? e.value : ''; };
const m2Copy = (G, txt, okT) => {
  const ok = () => G.toast(okT, 1600), ko = () => G.toast(T('Copie impossible : recopie-le à la main'), 2200);
  try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, ko); else ko(); } catch (e) { ko(); }
};

Object.assign(Game, {
  m2Open: false, m2Scr: '', m2From: null, hub: null,
  /* ouvre un écran du calque ; from : où revenir (sinon l'accueil, ou le menu « Multijoueur » d'où l'on vient) */
  showM2(scr, from) {
    if (!M2S[scr]) return;
    if (NetRace.live) NetRace.stop(this);          // un menu : la course en ligne s'arrête ici (retour au salon)
    this._m2Busy = true;
    try {
      if (this.titleOpen) this.hideTitle();
      if (this.quickOpen) this.hideQuick();
      if (this.careersOpen && this.hideCareers) this.hideCareers();
      $('results').classList.remove('on');
    } finally { this._m2Busy = false; }
    if (this.race && this.race.state !== 'menu' && !NetRace.live) this.race.state = 'menu';
    const fresh = this.m2Scr !== scr || !this.m2Open;
    if (fresh) { M2.msg = null; M2.ask = ''; M2.data = {}; M2.shown = {}; }
    this.m2Scr = scr; if (from !== undefined) this.m2From = from || null; else if (fresh) this.m2From = null;
    this.m2Open = true; this.syncMenu();
    $('m2').classList.add('on'); $('m2').dataset.scr = scr; if (scr === 'multi') this.menuBar('m2', 'tMulti');
    if (M2S[scr].open) M2S[scr].open(this);
    this.m2Render(fresh);
  },
  hideM2() { if (!this.m2Open) return; this.m2Open = false; $('m2').classList.remove('on'); this.syncMenu(); if (M2S[this.m2Scr] && M2S[this.m2Scr].close) M2S[this.m2Scr].close(this); },
  m2Redraw() { if (this.m2Open) this.m2Render(false); },
  m2Render(fresh) {
    const S = M2S[this.m2Scr], box = $('m2Scr'); if (!S || !box) return;
    const f = document.activeElement, inBox = f && box.contains(f), fid = inBox && f.id ? f.id : '', fm = inBox && f.dataset ? f.dataset.m : '';
    const vals = {}; if (!fresh) for (const e of box.querySelectorAll('input[id]')) vals[e.id] = e.type === 'checkbox' ? e.checked : e.value;
    const sc = box.querySelector('.m2body'), st = sc && !fresh ? sc.scrollTop : 0;
    box.innerHTML = S.render(this);
    for (const id in vals) { const e = $(id); if (e && box.contains(e)) { if (e.type === 'checkbox') e.checked = vals[id]; else if (e.value !== vals[id] && !e.hasAttribute('data-fixed')) e.value = vals[id]; } }
    const sc2 = box.querySelector('.m2body'); if (sc2 && st) sc2.scrollTop = st;
    let t = fid ? $(fid) : fm ? box.querySelector('[data-m="' + CSS.escape(fm) + '"]') : null;
    if (fresh) t = null;
    if (t && box.contains(t)) {          // le bouton choisi à la manette ou au clavier reste choisi
      if (Nav.focus && Nav.dev !== 'mouse' && Nav.cur && !Nav.cur.isConnected) Nav.focus(t, false);
      else if (t.matches('input')) { try { t.focus({ preventScroll: true }); } catch (e) { /* */ } }
    }
  },
  m2Back() {
    const S = M2S[this.m2Scr];
    if (S && S.back && S.back(this)) return;
    this.m2Leave();
  },
  /* quitte l'écran : vers d'où l'on vient, sinon l'accueil (qui renvoie au menu « Multijoueur » ouvert) */
  m2Leave() {
    const fr = this.m2From; this.m2From = null; this.hideM2();
    if (fr) { fr(); return; }
    this.showTitle();
  },
  async m2Run(id, fn) {
    if (M2.busy) return;
    M2.busy = id; M2.msg = null; this.m2Redraw();
    try { const m = await fn(); if (m) M2.msg = { t: m }; }
    catch (e) { console.warn('[comptes]', e && e.code ? e.code : e); M2.msg = { t: Online.say(e), bad: true }; }
    finally { M2.busy = ''; this.m2Redraw(); this.homeBar(); }
  },
  m2Act(k, v, el) {
    if (k === 'back') { this.m2Back(); return; }
    if (k === 'eye') { M2.shown = M2.shown || {}; M2.shown[v] = !M2.shown[v]; this.m2Redraw(); const e = $(v); if (e) { try { e.focus({ preventScroll: true }); const n = e.value.length; e.setSelectionRange(n, n); } catch (x) { /* */ } } return; }          // l'œil remplace la deuxième case « le même, encore une fois »
    if (k === 'go') { const sc = this.m2Scr; this.showM2(v, () => this.showM2(sc)); return; }
    const S = M2S[this.m2Scr]; if (S && S.act) S.act(this, k, v, el);
  },
  /* fin de l'accueil du premier lancement : l'accueil, puis le tutoriel proposé */
  welcomeDone() {
    try { localStorage.setItem('ovalia.welcome.v1', '1'); } catch (e) { /* */ }
    this.m2From = null; this.hideM2(); this._tutoAsked = false; this.showTitle(); Social.ping(true);
  },
  /* rejoindre un salon (invitation, ami) depuis n'importe quel menu */
  joinRoom(code) {
    if (!roomCodeOk(code)) return;
    const go = () => { NetRoom.join(code); this.showM2('room'); };
    if (NetRoom.on) { if (NetRoom.code === code) { this.showM2('room'); return; } NetRoom.leave(); setTimeout(go, 400); } else go();
  },
  /* pastilles de l'accueil (profil, amis, messages) */
  homeBar() {
    const el = $('tTop'); if (!el) return;
    const O = Online, M = O.me, N = Social.news, on = !!O.cfg;
    const who = M ? M.name : O.guest ? O.guest.name : T('Invité');
    const sub = !on ? T('Hors ligne') : M && M.acc ? (M.auto ? T('Compte · synchronisé') : T('Compte')) : M ? T('Compte sans mot de passe (ancien)') : T('Invité · créer un compte');
    let h = '';
    if (on && M) {
      h += '<div class="hbf" id="hbFriends" role="button" aria-label="' + T('Amis') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.8"/><path d="M16 14.6c2.7.2 4.6 2 5.4 5.4"/></svg>' + T('Amis') + (N.on ? '<span class="hbon"><i></i>' + T('{n} en ligne', { n: N.on }) + '</span>' : '') + '</div>';
      const nb = Math.max(N.unread | 0, N.req | 0);          // (une demande d'ami est aussi un message non lu)
      h += '<div class="hbm" id="hbMail" role="button" aria-label="' + (nb ? T('Messages, {n} nouveaux', { n: nb }) : T('Messages')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/></svg>' + (nb ? '<span class="hbn">' + Math.min(nb, 99) + '</span>' : '') + '</div>';
    }
    h += '<div class="hbp" id="hbMe" role="button" aria-label="' + T('Mon compte') + '">' + m2Ava(who) + '<span><b>' + escH(who) + '</b><small>' + escH(sub) + '</small></span></div>';
    if (el._h !== h) { el._h = h; el.innerHTML = h; }
  }
});

/* ---------- les écrans du compte ---------- */
/* nouvel appareil : l'envoi automatique y part à Non (vie privée, docs/VIE-PRIVEE.md) ; on le dit, sinon le joueur croit que ce qu'il joue ici est gardé */
const m2Coupe = () => (Online.me && Online.me.acc && !Online.me.auto ? ' ' + T('Envoi automatique coupé sur cet appareil : Mon compte pour l\'activer.') : '');
const m2Keep = () => '<label class="m2chk"><input type="checkbox" id="m2Keep"><span><b>' + T('Garder la partie de cet appareil') + '</b><small>' + T('Ta carrière, tes records, ta livrée et tes réglages passent dans le compte, puis sont envoyés automatiquement. Décoché : rien ne part, tu pourras l\'activer plus tard dans Mon compte.') + '</small></span></label>';
const m2RescueCard = (code, done) => '<div class="m2card m2resc"><small class="m2k">' + T('IMPORTANT · MONTRÉ UNE SEULE FOIS') + '</small><b>' + T('Ton code de secours') + '</b><div class="m2code olmono" id="m2Resc">' + Online.fmtRescue(code) + '</div>' +
  '<p>' + T('Note-le ou fais une capture : il te rend ton compte si tu oublies ton mot de passe.') + '</p><div class="qchips">' + m2Btn('rcopy', T('Copier')) + m2Btn(done, T('C\'est noté'), 'on') + '</div></div>';
const m2Gains = () => '<div class="m2card m2gain"><b>' + T('Ce que ton compte garde, partout') + '</b><ul><li>' + T('Carrières et saisons') + '</li><li>' + T('Records et fantômes') + '</li><li>' + T('Livrée et garage') + '</li><li>' + T('Amis et invitations') + '</li></ul><small>' + T('Pas d\'e-mail demandé. Pseudo : 2 à 20 caractères : lettres (accents acceptés), chiffres, espaces, points, tirets, apostrophes ou _ — commence par une lettre ou un chiffre.') + '</small></div>';

/* après connexion : la partie en ligne remplace-t-elle celle de l'appareil ? */
async function m2AfterLogin(G, r) {
  if (r && r.save) { const g = await Online.pull(); if (g) { M2.data.got = g; M2.ask = 'pull'; return ''; } }
  if (Online.me && Online.me.auto) { try { await Online.push(true); } catch (e) { /* plus tard, automatiquement */ } }          // sans opt-in, la connexion n'envoie rien
  return '';
}
function m2Import(G, g) {
  const r = Save.importText(g.text);
  if (!r.ok) throw Online.err('format');
  G.root = Save.load(); G.linkCareer(); G.setMode('quick'); G.gridMode = null; Input.setKeys(Save.keys);          // comme l'import d'un fichier (Game.doImport)
  G.applyUpgrades(G.player); G.applyOptions(); if (G.applyPaint) G.applyPaint();
  Online.me.rev = g.rev; Online.me.at = g.at || Date.now(); Online.store();
}

const m2GuestName = () => T(['Pilote', 'Fusée', 'Éclair', 'Comète', 'Tornade'][(Math.random() * 5) | 0]) + ' ' + (100 + Math.floor(Math.random() * 900));          // B5 : proposition visible, modifiable, relançable au dé
Object.assign(M2S, {
  /* premier lancement : compte, connexion ou invité */
  welcome: {
    back(G) { G.welcomeDone(); return true; },
    render() {
      const g = Online.guest;
      if (!g && !M2.data.guestSug) M2.data.guestSug = m2GuestName();          // B5 : pseudo proposé visible et modifiable, jamais tiré en cachette
      const sug = g ? g.name : M2.data.guestSug;
      return '<div class="m2wel"><div class="m2wl"><div class="logo" role="heading" aria-level="1">OVALIA</div><div class="tag">' + T('Ovales, circuits, karting, rallycross et drift') + '</div>' +
        '<div class="qchips" role="group" aria-label="' + T('Langue') + '"><div class="chip' + (I18N.lang === 'fr' ? ' on' : '') + '" data-m="lang:fr" role="button" aria-pressed="' + (I18N.lang === 'fr') + '">Français</div><div class="chip' + (I18N.lang === 'en' ? ' on' : '') + '" data-m="lang:en" role="button" aria-pressed="' + (I18N.lang === 'en') + '">English</div></div>' +
        '<h2>' + T('Bienvenue ! Comment veux-tu jouer ?') + '</h2><p>' + T('Tu pourras changer d\'avis à tout moment. Un invité peut créer son compte plus tard en gardant sa partie ; se connecter à un compte existant peut en revanche demander de choisir entre la partie de cet appareil et celle en ligne.') + '</p></div>' +
        '<div class="m2wr">' + m2Note() +
        '<div class="m2opt" data-m="go:signup" role="button"><span class="m2ot"><b>' + T('CRÉER UN COMPTE') + '</b></span><span>' + T('Ta partie sauvegardée et retrouvée sur tous tes appareils. Un pseudo et un mot de passe, sans e-mail.') + '</span></div>' +
        '<div class="m2opt" data-m="go:login" role="button"><span class="m2ot"><b>' + T('SE CONNECTER') + '</b></span><span>' + T('Tu as déjà un compte : retrouve ta carrière, tes records et tes amis.') + '</span></div>' +
        '<div class="m2opt flat"><span class="m2ot"><b>' + T('JOUER EN INVITÉ') + '</b></span><span>' + T('Tout de suite, sans mot de passe. Ta partie reste sur cet appareil ; en course en ligne, ton pseudo, tes messages et ton adresse IP sont visibles des autres joueurs du salon.') + '</span>' +
        '<p class="m2small">' + T('En ligne, les autres joueurs voient ton pseudo et ton adresse IP. Ne partage jamais d\'informations personnelles. Si tu es mineur, parles-en à un parent.') + ' <span class="tlink" data-m="go:privacy" role="button">' + T('Vie privée : ce qui est gardé et envoyé') + '</span></p>' +
        '<div class="olrow"><input id="m2Guest" class="m2in" type="text" maxlength="20" autocomplete="off" spellcheck="false" placeholder="' + T('Ton pseudo') + '" aria-label="' + T('Ton pseudo d\'invité') + '" data-enter="guest" data-fixed value="' + escH(sug) + '">' + '<div class="chip" data-m="dice" role="button" aria-label="' + T('Proposer un autre pseudo') + '" title="' + T('Proposer un autre pseudo') + '">⚄</div>' + m2Btn('guest', T('JOUER'), 'm2play') + '</div>' +
        '<p class="m2small">' + T('Ce pseudo est gardé sur cet appareil. Tu peux le changer ici ou plus tard dans Mon compte.') + '</p></div>' +
        '</div></div>';
    },
    act(G, k, v) {
      if (k === 'lang') { const cur = m2Val('m2Guest').trim(); if (cur) M2.data.guestSug = cur; G.profile.opt.lang = v === 'en' ? 2 : 1; G.applyOptions(); G.persist(); G.m2Redraw(); return; }          // B9 : la langue dès la bienvenue, gardée dans les réglages
      if (k === 'dice') { M2.data.guestSug = m2GuestName(); M2.msg = null; G.m2Redraw(); const e = $('m2Guest'); if (e) { e.focus(); e.select(); } return; }          // surprise : un dé pour un autre pseudo, rien n'est imposé
      if (k === 'go' && v === 'privacy') { G.showM2('privacy', () => G.showM2('welcome')); return; }
      if (k === 'guest') {
        const v = m2Val('m2Guest').trim();
        if (!v) { M2.msg = { t: T('Choisis un pseudo, ou touche le dé pour en proposer un.'), bad: true }; G.m2Redraw(); return; }          // B5 : plus de pseudo aléatoire invisible
        try { Online.setGuest(v); } catch (e) { M2.msg = { t: Online.say(e), bad: true }; G.m2Redraw(); return; }
        G.welcomeDone();
      }
    }
  },
  /* créer un compte (ou ajouter un mot de passe à son pilote en ligne) */
  signup: {
    render(G) {
      const M = Online.me, up = M && !M.acc, d = M2.data;
      if (!Online.cfg) return m2Head(T('CRÉER TON COMPTE')) + '<div class="m2body"><p class="qnote">' + T('Le jeu en ligne est coupé.') + '</p></div>';
      let L;
      if (d.rescue) L = '<div class="m2card"><b class="m2ok">' + T('Compte créé : bienvenue, {n} !', { n: escH(M ? M.name : '') }) + '</b><p>' + (d.kept ? T('Ta partie est maintenant dans ton compte, à reprendre sur un autre appareil.') : T('Ta partie de cet appareil reste ici ; ton compte part de zéro en ligne.')) + '</p></div>';
      else {
        const nh = d.nameSt === 'free' ? '<b class="ok">' + T('Ce pseudo est libre') + '</b>' : d.nameSt === 'taken' ? '<b class="bad">' + T('Ce pseudo est déjà pris') + '</b>' : d.nameSt === 'bad' ? '<b class="bad">' + T('2 à 20 caractères : lettres (accents acceptés), chiffres, espaces, points, tirets, apostrophes ou _ — commence par une lettre ou un chiffre') + '</b>' : T('2 à 20 caractères : lettres (accents acceptés), chiffres, espaces, points, tirets, apostrophes ou _ — commence par une lettre ou un chiffre');          // B7 : règle visible avant l'erreur
        L = m2Note() + (up ? '<p class="olp">' + T('Ton pilote en ligne {n} devient un compte : garde ton pseudo ou changes-en, et choisis un mot de passe.', { n: '<b>' + escH(M.name) + '</b>' }) + '</p>' : '') +
          '<form class="m2form" method="post" action="#" autocomplete="on" novalidate>' +          // vrai formulaire : les gestionnaires de mots de passe proposent d'enregistrer
          m2In('m2Name', T('Pseudo'), { v: up ? M.name : (Online.guest ? Online.guest.name : null), hint: nh, ac: 'username', enter: 'create' }) +
          m2In('m2Pass', T('Mot de passe'), { type: 'password', max: 72, ac: 'new-password', enter: 'create', hint: T('De 10 à 72 caractères. Sans e-mail : le code de secours montré ensuite est le seul moyen de récupérer le compte.') }) +
          '<p class="m2small">' + T('Le compte garde sur le serveur : pseudo, empreinte du mot de passe, amis, présence, temps, et ta partie si tu la gardes ci-dessous (envoi automatique ensuite, coupable dans Mon compte).') + ' <span class="tlink" data-m="go:privacy" role="button">' + T('Vie privée') + '</span></p>' +
          m2Keep() + m2Big('create', up ? T('AJOUTER LE MOT DE PASSE') : T('CRÉER MON COMPTE')) + '</form>';
      }
      const R = d.rescue ? m2RescueCard(d.rescue, 'noted') : m2Gains() + (up ? '' : '<div class="m2alt">' + T('Déjà un compte ?') + ' <span class="tlink" data-m="login" role="button">' + T('Se connecter') + '</span></div>');
      return m2Head(up ? T('AJOUTER UN MOT DE PASSE') : T('CRÉER TON COMPTE')) + '<div class="m2body m2two"><div class="m2col">' + L + '</div><div class="m2col">' + R + '</div></div>';
    },
    back(G) { if (M2.data.rescue) return true; return false; },          // le code de secours d'abord
    act(G, k, v) {
      const d = M2.data;
      if (k === 'login') { G.showM2('login', G.m2From); return; }
      if (k === 'go' && v === 'privacy') { G.showM2('privacy', () => G.showM2('signup', G.m2From)); return; }
      if (k === 'rcopy') { m2Copy(G, Online.fmtRescue(d.rescue), T('Code copié')); return; }
      if (k === 'noted') { d.rescue = null; if (G._welcome) { G._welcome = false; G.welcomeDone(); return; } G.showM2('account', null); return; }
      if (k !== 'create') return;
      const n = m2Val('m2Name'), p = m2Val('m2Pass'), keep = $('m2Keep') ? $('m2Keep').checked : false;
      if (!Online.cleanName(n)) { M2.msg = { t: T(ONLINE_ERR.name), bad: true }; G.m2Redraw(); return; }
      if (!Online.passOkNew(p)) { M2.msg = { t: T(ONLINE_ERR.pass), bad: true }; G.m2Redraw(); return; }
      G.m2Run('create', async () => {
        const r = await Online.signup(n, p, keep);
        d.kept = keep; if (keep) { try { await Online.push(true); } catch (e) { d.kept = false; } }
        d.rescue = String(r.rescue || ''); ['m2Pass'].forEach((id) => { const e = $(id); if (e) e.value = ''; });
        Social.ping(true); return '';
      });
    },
    input(G, id, v) {
      if (id !== 'm2Name') return;
      const d = M2.data; clearTimeout(d.nt);
      const c = Online.cleanName(v); if (!c) { d.nameSt = v.trim().length > 1 ? 'bad' : ''; G.m2Redraw(); return; }
      if (Online.me && Online.me.name.toLowerCase() === c.toLowerCase()) { d.nameSt = 'free'; G.m2Redraw(); return; }
      d.nt = setTimeout(() => { Online.nameFree(c).then((ok) => { if (m2Val('m2Name').trim() !== v.trim()) return; d.nameSt = ok == null ? 'bad' : ok ? 'free' : 'taken'; G.m2Redraw(); }, () => {}); }, 450);
    }
  },
  /* se connecter (et l'ancien code personnel) */
  login: {
    render(G) {
      const d = M2.data, M = Online.me;
      if (M2.ask === 'pull' && d.got) {
        return m2Head(T('SE CONNECTER')) + '<div class="m2body m2two"><div class="m2col"><div class="m2card"><b class="m2ok">' + T('Connecté : bonjour, {n} !', { n: escH(M.name) }) + '</b><p>' +
          T('Ta partie en ligne (envoyée {w}) : {l}.', { w: Online.when(d.got.at), l: escH(Online.labelText(d.got.label) || '—') }) + '</p><p>' + T('Laquelle veux-tu garder sur cet appareil ?') + '</p>' + m2Note() +
          '<div class="m2stack">' + m2Big('pull', T('RÉCUPÉRER MA PARTIE EN LIGNE')) + m2Big('keep', T('GARDER CELLE DE CET APPAREIL'), 'alt') + '</div><small class="m2small">' + T('« Garder celle de cet appareil » la met en ligne à la place de l\'autre.') + '</small></div></div><div class="m2col">' + m2Gains() + '</div></div>';
      }
      const legacy = M && !M.acc;
      let L = m2Note() + (legacy ? '<p class="olp">' + T('Ton pilote en ligne actuel ({n}) sera oublié sur cet appareil : note son code personnel avant, dans Mon compte.', { n: escH(M.name) }) + '</p>' : '') +
        '<form class="m2form" method="post" action="#" autocomplete="on" novalidate>' + m2In('m2LName', T('Pseudo'), { ac: 'username', enter: 'login', v: Online.guest ? Online.guest.name : null }) + m2In('m2LPass', T('Mot de passe'), { type: 'password', max: 72, ac: 'current-password', enter: 'login' }) +
        m2Big('login', T('SE CONNECTER')) + '</form>' + '<div class="m2alt"><span class="tlink" data-m="go:rescue" role="button">' + T('Mot de passe oublié ?') + '</span></div>';
      const R = '<div class="m2card"><b>' + T('Ancien pilote en ligne ?') + '</b><p>' + T('Tu avais un pilote avec un code personnel (26 lettres et chiffres) : entre-le pour le retrouver, puis ajoute-lui un mot de passe.') + '</p>' +
        '<div class="olrow"><input id="m2Code" class="m2in olmono" type="text" maxlength="40" autocomplete="off" spellcheck="false" placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXXX" aria-label="' + T('Code personnel') + '" data-enter="code">' + m2Btn('code', T('Retrouver')) + '</div></div>' +
        '<div class="m2alt">' + T('Pas encore de compte ?') + ' <span class="tlink" data-m="signup" role="button">' + T('Créer un compte') + '</span></div>';
      return m2Head(T('SE CONNECTER')) + '<div class="m2body m2two"><div class="m2col">' + L + '</div><div class="m2col">' + R + '</div></div>';
    },
    back(G) { if (M2.ask === 'pull') return true; return false; },
    act(G, k) {
      const d = M2.data;
      if (k === 'signup') { G.showM2('signup', G.m2From); return; }
      if (k === 'login') {
        const n = m2Val('m2LName'), p = m2Val('m2LPass');
        if (!n.trim() || !p) { M2.msg = { t: T(ONLINE_ERR.login), bad: true }; G.m2Redraw(); return; }
        G.m2Run('login', async () => { const r = await Online.login(n, p); const e = $('m2LPass'); if (e) e.value = ''; Social.ping(true); await m2AfterLogin(G, r); if (M2.ask !== 'pull') { G.m2Done(); return ''; } return ''; });
        return;
      }
      if (k === 'code') {
        const c = m2Val('m2Code'); if (!Online.parseCode(c)) { M2.msg = { t: T(ONLINE_ERR.secret), bad: true }; G.m2Redraw(); return; }
        G.m2Run('code', async () => { const r = await Online.restore(c); Social.ping(true); if (r && r.save) { const g = await Online.pull(); if (g) { d.got = g; M2.ask = 'pull'; return ''; } } G.m2Done(); return ''; });
        return;
      }
      if (k === 'pull') { G.m2Run('pull', async () => { m2Import(G, d.got); d.got = null; M2.ask = ''; G.toast(T('Partie récupérée.') + m2Coupe(), m2Coupe() ? 4200 : 1800); G.m2Done(); return ''; }); return; }
      if (k === 'keep') { G.m2Run('keep', async () => { await Online.push(true); d.got = null; M2.ask = ''; G.toast(T('Partie envoyée.'), 1800); G.m2Done(); return ''; }); return; }
    }
  },
  /* mot de passe oublié : le code de secours */
  rescue: {
    render(G) {
      const d = M2.data;
      if (d.rescue) return m2Head(T('MOT DE PASSE OUBLIÉ')) + '<div class="m2body m2two"><div class="m2col"><div class="m2card"><b class="m2ok">' + T('C\'est réglé : nouveau mot de passe enregistré.') + '</b><p>' + T('Ton ancien code de secours ne marche plus : voici le nouveau.') + '</p></div></div><div class="m2col">' + m2RescueCard(d.rescue, 'noted') + '</div></div>';
      return m2Head(T('MOT DE PASSE OUBLIÉ')) + '<div class="m2body m2two"><div class="m2col">' + m2Note() +
        m2In('m2RName', T('Pseudo'), { ac: 'username', enter: 'go' }) + m2In('m2RCode', T('Code de secours'), { max: 24, mono: true, ph: 'XXXX-XXXX-XXXX-XXXX', enter: 'go' }) +
        m2In('m2RPass', T('Nouveau mot de passe'), { type: 'password', max: 72, ac: 'new-password', enter: 'go', hint: T('De 10 à 72 caractères') }) +
        m2Big('rgo', T('CHANGER LE MOT DE PASSE')) + '</div><div class="m2col"><div class="m2card"><b>' + T('Le code de secours') + '</b><p>' + T('16 lettres et chiffres, montrés une seule fois à la création du compte. Sans lui, un mot de passe oublié ne peut pas être changé : il n\'y a pas d\'e-mail.') + '</p></div></div></div>';
    },
    back() { return !!M2.data.rescue; },
    act(G, k) {
      const d = M2.data;
      if (k === 'go' || k === 'rgo') {
        const n = m2Val('m2RName'), c = m2Val('m2RCode'), p = m2Val('m2RPass');
        if (!Online.passOkNew(p)) { M2.msg = { t: T(ONLINE_ERR.pass), bad: true }; G.m2Redraw(); return; }
          G.m2Run('rgo', async () => { const r = await Online.rescueIn(n, c, p); d.rescue = String(r.rescue || ''); d.save = r.save; Social.ping(true); return ''; });
        return;
      }
      if (k === 'rcopy') { m2Copy(G, Online.fmtRescue(d.rescue), T('Code copié')); return; }
      if (k === 'noted') {
        d.rescue = null;
        G.m2Run('noted', async () => { if (d.save) { const g = await Online.pull(); if (g) { G.showM2('login', G.m2From); M2.data.got = g; M2.ask = 'pull'; G.m2Redraw(); return ''; } } G.m2Done(); return ''; });
      }
    }
  },
  /* Mon compte : carte du pilote, sauvegarde, pseudo, mot de passe, code de secours, appareil */
  account: {
    open() { Social.ping(true); },
    render(G) {
      const O = Online, M = O.me, d = M2.data, c = (G.root.meta && G.root.meta.cnt) || {};
      const head = m2Head(T('MON COMPTE'), O.cfg && M ? '<div class="chip m2hr" data-m="friends" role="button"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.8"/><path d="M16 14.6c2.7.2 4.6 2 5.4 5.4"/></svg>' + T('Mes amis') + '</div>' : '');
      const name = O.displayName();
      const card = '<div class="m2card m2pilot"><div class="m2who">' + m2Ava(name, M && O.cfg) + '<span><b>' + escH(name) + '</b><small>' + (M && M.acc ? T('Compte OVALIA') : M ? T('Compte sans mot de passe (ancien)') : T('Invité · ta partie reste sur cet appareil')) + '</small></span></div>' +
        '<div class="m2car">' + carArt(G) + '<span>#' + (G.root.meta.paint ? G.root.meta.paint.num : 24) + '</span><div class="chip" data-m="paint" role="button">' + T('Modifier la livrée') + '</div></div>' +
        '<div class="m2stats"><div><b>' + (c.races | 0) + '</b><span>' + T('courses') + '</span></div><div><b>' + (c.wins | 0) + '</b><span>' + T('victoires') + '</span></div><div><b>' + (c.podiums | 0) + '</b><span>' + T('podiums') + '</span></div><div><b>' + (c.laps | 0) + '</b><span>' + T('tours') + '</span></div></div>' +
        (M ? '<small class="m2small">' + T('Ta carte de pilote est visible par tes amis et dans les salons.') + '</small>' : '') + '</div>';
      let R = m2Note();
      if (!O.cfg) R += '<div class="m2card"><p>' + T('Le jeu en ligne est coupé.') + '</p></div>';
      else if (!M) {
        R += '<div class="m2card m2cta"><b>' + T('Crée ton compte') + '</b><p>' + T('Ta partie sauvegardée et retrouvée sur tous tes appareils, des amis, des invitations. Un pseudo et un mot de passe, sans e-mail.') + '</p><div class="m2stack">' + m2Big('go:signup', T('CRÉER UN COMPTE')) + m2Big('go:login', T('SE CONNECTER'), 'alt') + '</div></div>' +
          '<div class="m2rows"><div class="m2row"><div><b>' + T('Pseudo d\'invité') + '</b><span>' + T('Affiché dans les salons en ligne') + '</span></div>' +
          '<div class="m2row"><div><b>' + T('Vie privée') + '</b><span>' + T('En ligne, ton pseudo et ton adresse IP sont visibles des autres joueurs du salon.') + '</span></div>' + m2Btn('go:privacy', T('Lire')) + '</div>' +
          (M2.ask === 'gname' ? '<div class="olrow"><input id="m2GName" class="m2in" type="text" maxlength="20" autocomplete="off" spellcheck="false" data-enter="gsave" data-fixed value="' + escH(O.guest ? O.guest.name : '') + '" aria-label="' + T('Pseudo d\'invité') + '">' + m2Btn('gsave', T('OK'), 'on') + '</div>' : m2Btn('ask:gname', T('Changer'))) + '</div></div>';
      } else {
        const S = M.at ? T('Dernier échange : {w}', { w: O.when(M.at) }) : T('Rien d\'envoyé depuis cet appareil.');
        R += '<div class="m2card m2sync"><div class="m2row"><div><b>' + T('Sauvegarde en ligne') + '</b><span>' + escH(S) + (M.auto ? ' · ' + T('sauvegarde automatique') : '') + '</span></div>' + m2Btn('sync', T('Synchroniser'), 'on') + '</div>';
        if (M2.ask === 'conflict' && d.conf) R += '<div class="olask"><p>' + T('La partie en ligne a changé depuis (autre appareil, {w}) : {l}. La remplacer par celle-ci ?', { w: O.when(Date.parse(d.conf.at)), l: escH(O.labelText(d.conf.label) || '—') }) + '</p><div class="qchips">' + m2Btn('pushf', T('Remplacer')) + m2Btn('pull', T('Récupérer plutôt')) + m2Btn('no', T('Annuler')) + '</div></div>';
        else if (M2.ask === 'pull' && d.got) R += '<div class="olask"><p>' + T('Partie en ligne envoyée {w} : {l}. Elle remplace ta partie sur cet appareil.', { w: O.when(d.got.at), l: escH(O.labelText(d.got.label) || '—') }) + '</p><div class="qchips">' + m2Btn('imp', T('Remplacer ma partie'), 'on') + m2Btn('no', T('Annuler')) + '</div></div>';
        R += '<div class="srow"><div class="sl"><b>' + T('Envoi automatique') + '</b><small>' + T('Après chaque changement (jamais pendant que tu roules) et quand tu quittes le jeu') + '</small></div>' + G.qChips('auto', [[0, T('Non')], [1, T('Oui')]], M.auto ? 1 : 0).replace(/data-q=/g, 'data-m=') + '</div>' +
          '<div class="qchips">' + m2Btn('pull', T('Récupérer ma partie')) + '</div></div>';
        R += '<div class="m2rows">';
        if (M.acc) R += '<div class="m2row"><div><b>' + T('Autres appareils') + '</b><span>' + T('Déconnecte ton compte partout ailleurs ; cet appareil reste connecté.') + '</span></div>' + m2Btn('revoke', T('Déconnecter les autres')) + '</div>';
        R += '<div class="m2row"><div><b>' + T('Mode invisible') + '</b><span>' + T('Tes amis te voient hors ligne ; tu ne reçois plus les invitations en direct.') + '</span></div>' + G.qChips('invis', [[0, T('Non')], [1, T('Oui')]], Social.invisible() ? 1 : 0).replace(/data-q=/g, 'data-m=') + '</div>';
        R += '<div class="m2row"><div><b>' + T('Vie privée') + '</b><span>' + T('Ce qui est gardé sur cet appareil, sur le serveur, et vu par les autres joueurs.') + '</span></div>' + m2Btn('go:privacy', T('Lire')) + '</div>';
        { const bl = typeof netBlockedList === 'function' ? netBlockedList() : [];
          if (bl.length) R += '<div class="m2row"><div><b>' + T('Joueurs bloqués') + '</b><span>' + bl.map((x) => escH(x.n)).join(', ') + '</span></div>' + bl.map((x) => m2Btn('unblock:' + encodeURIComponent(x.n), T('Débloquer {n}', { n: escH(x.n) }))).join('') + '</div>'; }
        R += '<div class="m2row"><div><b>' + T('Pseudo') + '</b><span>' + escH(M.name) + '</span></div>' + (M2.ask === 'name' ? '' : m2Btn('ask:name', T('Changer'))) + '</div>';
        if (M2.ask === 'name') R += '<div class="m2sub"><div class="olrow"><input id="m2NName" class="m2in" type="text" maxlength="20" autocomplete="off" spellcheck="false" data-enter="rename" data-fixed value="' + escH(M.name) + '" aria-label="' + T('Nouveau pseudo') + '">' + m2Btn('rename', T('OK'), 'on') + m2Btn('no', T('Annuler')) + '</div></div>';
        if (M.acc) {
          R += '<div class="m2row"><div><b>' + T('Mot de passe') + '</b><span>' + T('De 10 à 72 caractères pour un nouveau mot de passe') + '</span></div>' + (M2.ask === 'pass' ? '' : m2Btn('ask:pass', T('Changer'))) + '</div>';
          if (M2.ask === 'pass') R += '<div class="m2sub">' + m2In('m2Old', T('Mot de passe actuel'), { type: 'password', max: 72, ac: 'current-password' }) + m2In('m2New', T('Nouveau mot de passe'), { type: 'password', max: 72, ac: 'new-password' }) + '<div class="qchips">' + m2Btn('pset', T('Changer le mot de passe'), 'on') + m2Btn('no', T('Annuler')) + '</div></div>';
          R += '<div class="m2row"><div><b>' + T('Code de secours') + '</b><span>' + T('Sert si tu oublies ton mot de passe') + '</span></div>' + (M2.ask === 'resc' || d.rescue ? '' : m2Btn('ask:resc', T('Nouveau code'))) + '</div>';
          if (d.rescue) R += '<div class="m2sub">' + m2RescueCard(d.rescue, 'noted') + '</div>';
          else if (M2.ask === 'resc') R += '<div class="m2sub"><p class="m2small">' + T('L\'ancien code ne marchera plus.') + '</p>' + m2In('m2RP', T('Ton mot de passe'), { type: 'password', max: 72, ac: 'current-password', enter: 'rnew' }) + '<div class="qchips">' + m2Btn('rnew', T('Nouveau code'), 'on') + m2Btn('no', T('Annuler')) + '</div></div>';
          R += '<div class="m2row"><div><b>' + T('Cet appareil') + '</b><span>' + T('Connecté · ta partie reste aussi sur cet appareil') + '</span></div>' + m2Btn('logout', T('Se déconnecter')) + '</div>';
        } else {
          R += '<div class="m2row"><div><b>' + T('Mot de passe') + '</b><span>' + T('Ajoute-le pour faire de ton pilote un vrai compte') + '</span></div>' + m2Btn('go:signup', T('Ajouter'), 'on') + '</div>';
          R += '<div class="m2row"><div><b>' + T('Ton code personnel') + '</b><span>' + T('Il retrouve ton pilote sur un autre appareil. Garde-le pour toi.') + '</span></div>' + (M2.ask === 'code' ? m2Btn('no', T('Cacher')) : m2Btn('ask:code', T('Afficher'))) + '</div>';
          if (M2.ask === 'code') R += '<div class="m2sub"><div class="m2code olmono">' + O.fmtCode(M.s) + '</div><div class="qchips">' + m2Btn('ccopy', T('Copier')) + '</div></div>';
          R += '<div class="m2row"><div><b>' + T('Cet appareil') + '</b><span>' + T('Le pilote reste en ligne : sans ton code, tu ne pourras plus le retrouver.') + '</span></div>' + m2Btn('forget', T('Oublier')) + '</div>';
        }
        R += '</div>';
        R += '<div class="m2row m2danger"><div><b>' + (M.acc ? T('Supprimer mon compte') : T('Tout effacer en ligne')) + '</b><span>' + T('Efface ton pilote, tes temps et ta sauvegarde en ligne. Ta partie sur cet appareil reste.') + '</span></div>' + (M2.ask === 'del' ? '' : m2Btn('ask:del', T('Supprimer'), 'danger')) + '</div>';
        if (M2.ask === 'del') R += '<div class="m2sub">' + (M.acc ? m2In('m2DP', T('Ton mot de passe'), { type: 'password', max: 72, ac: 'current-password' }) : '') + '<div class="qchips">' + m2Btn('del', T('Oui, tout effacer'), 'warn') + m2Btn('no', T('Annuler')) + '</div></div>';
      }
      return head + '<div class="m2body m2two"><div class="m2col">' + card + '</div><div class="m2col">' + R + '</div></div>';
    },
    back() { if (M2.data.rescue) return true; return false; },
    act(G, k, v) {
      const O = Online, M = O.me, d = M2.data;
      if (k === 'friends') { G.showM2('friends', () => G.showM2('account')); return; }
      if (k === 'paint') { G.hideM2(); G.openPanel('paint', () => G.showM2('account')); return; }
      if (k === 'ask') { M2.ask = v; M2.msg = null; G.m2Redraw(); const f = { name: 'm2NName', pass: 'm2Old', resc: 'm2RP', del: 'm2DP', gname: 'm2GName' }[v]; if (f && $(f)) $(f).focus(); return; }
      if (k === 'no') { M2.ask = ''; d.conf = null; d.got = null; G.m2Redraw(); return; }
      if (k === 'go' && v === 'privacy') { G.showM2('privacy', () => G.showM2('account')); return; }
      if (k === 'invis') { Social.setInvisible(+v === 1); G.m2Redraw(); G.homeBar(); return; }
      if (k === 'revoke') {
        G.m2Run('revoke', async () => {
          try { await Online.rpc('ovalia_sessions_revoke_others', { p_secret: Online.me.s }); M2.msg = { t: T('Autres appareils déconnectés.'), bad: false }; }
          catch (e) { M2.msg = { t: T('Pas encore activé sur le serveur : les autres appareils restent connectés pour l\'instant.'), bad: true }; }
          return '';
        });
        return;
      }
      if (k === 'unblock') { if (typeof netUnblock === 'function') netUnblock(decodeURIComponent(v)); G.m2Redraw(); return; }
      if (k === 'gsave') { try { O.setGuest(m2Val('m2GName')); M2.ask = ''; M2.msg = null; } catch (e) { M2.msg = { t: O.say(e), bad: true }; } G.m2Redraw(); G.homeBar(); return; }
      if (!M) return;
      if (k === 'auto') { M.auto = +v ? 1 : 0; O.store(); G.m2Redraw(); G.homeBar(); return; }
      if (k === 'sync' || k === 'pushf') { G.m2Run(k, async () => { const r = await O.push(k === 'pushf'); if (r && r.conflict) { d.conf = r; M2.ask = 'conflict'; return ''; } M2.ask = ''; d.conf = null; return T('Partie envoyée.'); }); return; }
      if (k === 'pull') { G.m2Run('pull', async () => { d.conf = null; const g = await O.pull(); if (!g) { M2.ask = ''; return T('Aucune partie en ligne pour l\'instant.'); } d.got = g; M2.ask = 'pull'; return ''; }); return; }
      if (k === 'imp') { G.m2Run('imp', async () => { m2Import(G, d.got); d.got = null; M2.ask = ''; return T('Partie récupérée.') + m2Coupe(); }); return; }
      if (k === 'rename') {
        const n = m2Val('m2NName'); if (!O.cleanName(n)) { M2.msg = { t: T(ONLINE_ERR.name), bad: true }; G.m2Redraw(); return; }
        if (O.cleanName(n) === M.name) { M2.ask = ''; G.m2Redraw(); return; }
        G.m2Run('rename', async () => { await O.register(n); M2.ask = ''; return T('Pseudo changé : {n}', { n: O.me.name }); }); return;
      }
      if (k === 'pset') {
        const a = m2Val('m2Old'), b = m2Val('m2New');
        if (!O.passOkNew(b)) { M2.msg = { t: T(ONLINE_ERR.pass), bad: true }; G.m2Redraw(); return; }
        G.m2Run('pset', async () => { await O.passSet(a, b); M2.ask = ''; return T('Mot de passe changé.'); }); return;
      }
      if (k === 'rnew') { const p = m2Val('m2RP'); G.m2Run('rnew', async () => { d.rescue = await O.rescueNew(p); M2.ask = ''; return ''; }); return; }
      if (k === 'rcopy') { m2Copy(G, O.fmtRescue(d.rescue), T('Code copié')); return; }
      if (k === 'noted') { d.rescue = null; G.m2Redraw(); return; }
      if (k === 'ccopy') { m2Copy(G, O.fmtCode(M.s), T('Code copié')); return; }
      if (k === 'logout') { G.m2Run('logout', async () => { if (NetRoom.on) NetRoom.leave(); await O.logout(); Social.friends = null; Social.inbox = null; Social.news = { unread: 0, req: 0, on: 0, inv: [] }; return T('Déconnecté : ta partie reste sur cet appareil.'); }); return; }
      if (k === 'forget') { if (M2.ask !== 'forget') { M2.ask = 'forget'; M2.msg = { t: T('Le pilote reste en ligne : sans ton code, tu ne pourras plus le retrouver. Note-le avant.'), bad: true }; G.m2Redraw(); return; } M2.ask = ''; const n = M.name; O.forget(); O.setGuest(n); M2.msg = { t: T('Pilote oublié sur cet appareil.') }; G.m2Redraw(); G.homeBar(); return; }
      if (k === 'del') {
        const p = m2Val('m2DP');
        G.m2Run('del', async () => { if (NetRoom.on) NetRoom.leave(); if (M.acc) await O.del(p); else { const n = M.name; await O.erase(); O.setGuest(n); } M2.ask = ''; Social.friends = null; Social.inbox = null; return T('Tout est effacé en ligne.'); });
      }
    }
  },
  /* vie privée : la version courte, dans le jeu (texte complet : docs/VIE-PRIVEE.md) */
  privacy: {
    render() {
      const P = (t) => '<p>' + T(t) + '</p>';
      const L = '<div class="m2card">' + P('<b>Sans compte et sans en ligne</b> : ta partie reste dans ton navigateur, rien n\'est envoyé à un serveur de jeu.') +
        P('<b>Avec un compte</b> : pseudo, empreinte du mot de passe (jamais en clair), code de secours (empreinte), appareils connectés, amis, messages système, présence, temps et fantômes, et ta partie si l\'envoi automatique est activé, sont gardés sur le serveur du jeu (Supabase). Aucun e-mail, aucune publicité.') +
        P('<b>En course en ligne</b> (compte ou invité) : les autres joueurs du salon voient ton pseudo, ta livrée, tes messages et ton <b>adresse IP</b> (connexion directe entre navigateurs). Des serveurs de Google et Cloudflare aident à établir la connexion et voient aussi ton adresse IP.') + '</div>';
      const R = '<div class="m2card">' + P('<b>Discussion</b> : messages tout faits dans les salons publics, texte libre seulement avec un code de salon (quiconque a le code ou le lien peut entrer). Un filtre masque insultes et coordonnées, sans être parfait. Tu peux masquer la discussion, bloquer et signaler un joueur.') +
        P('<b>Tes choix</b> : jouer sans compte ; couper l\'envoi automatique et passer en mode invisible dans Mon compte ; exporter ta partie (Réglages → Partie, sans le compte ni les replays) ; supprimer ton compte en ligne (Mon compte) ; tout effacer sur cet appareil (Réglages → Partie), ce qui n\'efface pas le compte en ligne.') +
        P('<b>Si tu es mineur</b> : parles-en à un parent, ne donne jamais ton vrai nom, ton école, ton adresse ou ton numéro, et bloque tout joueur qui te met mal à l\'aise.') + '</div>';
      return m2Head(T('VIE PRIVÉE')) + '<div class="m2body m2two"><div class="m2col">' + L + '</div><div class="m2col">' + R + '</div></div>';
    }
  },
  /* amis et messages */
  friends: {
    open(G) { M2.data.tab = M2.data.tab || 'list'; Social.loadFriends(G); Social.loadInbox(G); },
    render(G) {
      const O = Online, M = O.me, d = M2.data, F = Social.friends || [];
      if (!O.cfg || !M) {
        return m2Head(T('AMIS')) + '<div class="m2body m2two"><div class="m2col"><div class="m2card m2cta"><b>' + T('Des amis, des invitations') + '</b><p>' + T('Avec un compte, ajoute tes amis par leur pseudo : tu vois qui est en ligne, tu les invites dans ton salon en un clic, et tu sais quand ils battent ton temps.') + '</p>' +
          (O.cfg ? '<div class="m2stack">' + m2Big('go:signup', T('CRÉER UN COMPTE')) + m2Big('go:login', T('SE CONNECTER'), 'alt') + '</div>' : '<p>' + T('Le jeu en ligne est coupé.') + '</p>') + '</div></div><div class="m2col"></div></div>';
      }
      const nb = (f) => !(typeof netBlocked === 'function' && netBlocked(f.n, f.id));
      const ok = F.filter((f) => f.k === 'ok' && nb(f)), req = F.filter((f) => f.k === 'in' && nb(f)), out = F.filter((f) => f.k === 'out');
      const tabs = '<div class="qtabs" role="tablist"><div class="qtab' + (d.tab === 'list' ? ' on' : '') + '" data-m="tab:list" role="tab" aria-selected="' + (d.tab === 'list') + '">' + T('Mes amis · {n}', { n: ok.length }) + '</div><div class="qtab' + (d.tab === 'req' ? ' on' : '') + '" data-m="tab:req" role="tab" aria-selected="' + (d.tab === 'req') + '">' + T('Demandes · {n}', { n: req.length }) + '</div></div>';
      let L = m2Note() + '<div class="m2add"><label for="m2Add">' + T('Ajouter un ami') + '</label><div class="olrow"><input id="m2Add" class="m2in" type="text" maxlength="20" autocomplete="off" spellcheck="false" placeholder="' + T('Son pseudo') + '" data-enter="add">' + m2Btn('add', T('Envoyer la demande'), 'on') + '</div></div>';
      const room = NetRoom.on && NetRoom.code;
      const row = (f) => {
        let a = '';
        if (f.k === 'in') a = m2Btn('yes:' + f.id, T('Accepter'), 'on') + m2Btn('nope:' + f.id, T('Refuser')) + m2Btn('block:' + encodeURIComponent(f.n), T('Bloquer'));
        else if (f.k === 'out') a = m2Btn('del:' + f.id, T('Annuler'));
        else {
          if (f.on && f.room && roomCodeOk(f.room) && f.room !== room) a += m2Btn('join:' + f.room, T('Rejoindre'), 'on');
          else if (f.on && room && f.s !== 'race') a += m2Btn('inv:' + f.id, T('Inviter'), 'on');
          else if (f.on && !room && f.s !== 'race' && f.s !== 'room') a += m2Btn('invnew:' + f.id, T('Inviter'), 'on');
          a += m2Btn('block:' + encodeURIComponent(f.n), T('Bloquer'));
          a += d.ask === f.id ? m2Btn('del:' + f.id, T('Retirer ?'), 'warn') : m2Btn('askdel:' + f.id, '✕', 'm2x');
        }
        return '<div class="m2fr' + (f.on ? ' on' : '') + '">' + m2Ava(f.n, f.on && f.k === 'ok') + '<div class="m2fn"><b>' + escH(f.n) + '</b><span>' + escH(Social.where(f)) + '</span></div><div class="m2fa">' + a + '</div></div>';
      };
      if (Social.friends == null) L += '<div class="qnote">' + (Social.fErr ? escH(O.say(Social.fErr)) : T('Chargement…')) + '</div>';
      else if (d.tab === 'req') L += req.length || out.length ? '<div class="m2list">' + req.map(row).join('') + out.map(row).join('') + '</div>' : '<div class="qnote">' + T('Aucune demande en attente.') + '</div>';
      else L += ok.length ? '<div class="m2list">' + req.map(row).join('') + ok.map(row).join('') + '</div>' : (req.length ? '<div class="m2list">' + req.map(row).join('') + '</div>' : '') + '<div class="qnote">' + T('Pas encore d\'amis : ajoute-les par leur pseudo.') + '</div>';
      const I = Social.inbox, nNew = I ? I.filter((m) => m.new).length : 0;
      let R = '<div class="m2mh"><b>' + T('MESSAGES') + '</b>' + (nNew ? '<span>' + T(nNew > 1 ? '{n} nouveaux' : '{n} nouveau', { n: nNew }) + '</span>' : '') + '</div>';
      if (I == null) R += '<div class="qnote">' + (Social.iErr ? escH(O.say(Social.iErr)) : T('Chargement…')) + '</div>';
      else if (!I.length) R += '<div class="qnote">' + T('Aucun message pour l\'instant.') + '</div>';
      else R += I.filter((m) => !(typeof netBlocked === 'function' && netBlocked(m.n))).map((m) => {
        const n = '<b>' + escH(m.n || '?') + '</b>', w = '<small>' + escH(Online.when(Date.parse(m.at))) + '</small>', D = m.d || {};
        if (m.k === 'inv') {
          const sub = Social.invText(m), fresh = Date.now() - Date.parse(m.at) < 15 * 60000 && roomCodeOk(D.c);
          return '<div class="m2msg' + (m.new ? ' new' : '') + '"><span>' + T('{n} t\'invite dans son salon', { n }) + (sub ? ' : ' + escH(sub) : '') + '</span>' + w + (fresh ? '<div class="qchips">' + m2Btn('join:' + D.c, T('Rejoindre'), 'on') + '</div>' : '') + '</div>';
        }
        if (m.k === 'beat') {
          const p = /^tt:([a-z0-9_]+):([a-z0-9_]+)$/.exec(D.b || ''), tr = p && TRACKS[p[2]] ? T(TRACKS[p[2]].name) : '';
          return '<div class="m2msg' + (m.new ? ' new' : '') + '"><span>' + T('{n} a battu ton temps au contre-la-montre : {t} en {s}', { n, t: escH(tr), s: fmtTime((D.t | 0) / 1000) }) + '</span>' + w + (p && CAT[p[1]] && TRACKS[p[2]] ? '<div class="qchips">' + m2Btn('ghost:' + D.b + '|' + m.p, T('Courir contre son fantôme'), 'on') + '</div>' : '') + '</div>';
        }
        if (m.k === 'req') return '<div class="m2msg' + (m.new ? ' new' : '') + '"><span>' + T('{n} veut être ton ami', { n }) + '</span>' + w + '</div>';
        if (m.k === 'acc') return '<div class="m2msg' + (m.new ? ' new' : '') + '"><span>' + T('{n} a accepté ta demande d\'ami', { n }) + '</span>' + w + '</div>';
        return '';
      }).join('');
      return m2Head(T('AMIS'), tabs) + '<div class="m2body m2two m2fr2"><div class="m2col">' + L + '</div><div class="m2col m2box">' + R + '</div></div>';
    },
    act(G, k, v) {
      const O = Online, d = M2.data;
      if (k === 'tab') { d.tab = v === 'req' ? 'req' : 'list'; G.m2Redraw(); return; }
      if (!O.ready()) return;
      const reload = () => Social.loadFriends(G);
      if (k === 'add') {
        const n = m2Val('m2Add').trim(); if (!n) return;
        G.m2Run('add', async () => { const r = await O.rpc('ovalia_friend_add', { p_secret: O.me.s, p_name: n }); const e = $('m2Add'); if (e) e.value = ''; reload(); return r && r.k === 'ok' ? T('Vous êtes amis, {n} et toi !', { n: r.name }) : T('Demande envoyée à {n}.', { n: r ? r.name : n }); });
        return;
      }
      if (k === 'yes' || k === 'nope') { G.m2Run(k + ':' + v, async () => { await O.rpc('ovalia_friend_answer', { p_secret: O.me.s, p_id: v, p_ok: k === 'yes' }); await Social.loadFriends(G); Social.ping(true); return ''; }); return; }
      if (k === 'block') { const n = decodeURIComponent(v); if (typeof netBlock === 'function' && netBlock(n)) G.toast(T('{n} est bloqué : ses messages et invitations sont masqués sur cet appareil.', { n }), 3000); G.m2Redraw(); return; }
      if (k === 'askdel') { d.ask = v; G.m2Redraw(); return; }
      if (k === 'del') { d.ask = ''; G.m2Run(k + ':' + v, async () => { await O.rpc('ovalia_friend_del', { p_secret: O.me.s, p_id: v }); await Social.loadFriends(G); return ''; }); return; }
      if (k === 'join') { G.joinRoom(v); return; }
      if (k === 'inv') { G.m2Run(k + ':' + v, async () => { await G.sendInvite(v); return T('Invitation envoyée.'); }); return; }
      if (k === 'invnew') {          // pas encore de salon : on en ouvre un, puis l'invitation part
        G.pendingInv = v; NetRoom.create(false); G.showM2('room'); return;
      }
      if (k === 'ghost') {
        const i = v.lastIndexOf('|'), board = v.slice(0, i), pid = v.slice(i + 1), p = /^tt:([a-z0-9_]+):([a-z0-9_]+)$/.exec(board); if (!p) return;
        G.m2Run(k, async () => {
          const r0 = await O.rpc('ovalia_ghost', { p_board: board, p_player: pid }), r = r0 && GhostShare.decode(r0.g);
          if (!r) return T('Fantôme indisponible');
          r.name = ghName(r0.n || r.name || ''); GhostShare.add(r);
          const q = quickCfg(); q.ghost = 2; q.cat = r.cat; q.track = r.track; G.persist();
          G.toast(T('Fantôme de {n} prêt ({t}) : lance la course !', { n: r.name || T('Anonyme'), t: fmtTime(r.t) }), 2800);
          G.hideM2(); G.showQuick('tt'); return '';
        });
      }
    }
  }
});

Object.assign(Game, {
  /* fin d'un écran de connexion : l'accueil du premier lancement, sinon Mon compte */
  m2Done() { if (this._welcome) { this._welcome = false; this.welcomeDone(); return; } this.showM2('account', this.m2From); },
  async sendInvite(fid) {
    const R0 = NetRoom; if (!R0.on || !Online.ready()) throw Online.err('room');
    const c = R0.cfg || {};
    await Online.rpc('ovalia_invite', { p_secret: Online.me.s, p_to: fid, p_code: R0.code, p_k: c.cat || null, p_t: c.track || null });
  }
});

/* ---------- branchements ---------- */
{
  const G = Game;
  /* le calque des écrans */
  const box = document.createElement('div'); box.id = 'm2'; box.innerHTML = '<div class="scr" id="m2Scr"></div>'; document.body.appendChild(box);
  box.addEventListener('pointerdown', (e) => {
    const el = e.target.closest ? e.target.closest('[data-m]') : null; if (!el || !box.contains(el)) return;
    e.preventDefault(); e.stopPropagation();
    if (el.classList.contains('dim')) return;
    const a = el.dataset.m, i = a.indexOf(':'), k = i < 0 ? a : a.slice(0, i), v = i < 0 ? '' : a.slice(i + 1);
    G.m2Act(k, v, el);
  });
  box.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-m]')) e.preventDefault(); });
  box.addEventListener('keyup', (e) => {          // Entrée dans un champ : le bouton qui va avec (keyup : l'appui des champs est arrêté plus haut)
    if (e.key !== 'Enter' || !e.target || !e.target.dataset || !e.target.dataset.enter) return;
    e.preventDefault(); G.m2Act(e.target.dataset.enter, '', e.target);
  });
  box.addEventListener('input', (e) => { const S = M2S[G.m2Scr]; if (S && S.input && e.target && e.target.id) S.input(G, e.target.id, e.target.value); });
  /* les lettres tapées dans un mot de passe ne pilotent pas la voiture (comme les champs de texte, 15q-custom.js) */
  window.addEventListener('keydown', (e) => { const t = e.target; if (t && t.tagName === 'INPUT' && t.type === 'password' && !/^(Escape|Tab|ArrowUp|ArrowDown)$/.test(e.code)) e.stopImmediatePropagation(); }, true);
  /* menus ouverts, scène inutile sous un écran opaque */
  const oo = G.overlayOpen; G.overlayOpen = function () { return oo.call(this) || this.m2Open; };
  const sm = G.syncMenu; G.syncMenu = function () { sm.call(this); if (this.m2Open) document.body.classList.add('inmenu'); };
  const rd = G.render; G.render = function () { if (this.m2Open && this.m2Scr !== 'multi') return; return rd.apply(this, arguments); };
  /* Échap / B : le retour de l'écran ouvert */
  const on0 = Input.on;
  Input.on = function (n, f) {
    if (n === 'pause') { const f0 = f; f = function () { if (G.m2Open && !G.panelOpen && !G.storyOpen && !G.settingsOpen) return G.m2Back(); return f0.apply(this, arguments); }; }
    return on0.call(this, n, f);
  };
  /* un autre écran s'ouvre : le calque se ferme */
  const ht = G.hideTitle;
  G.hideTitle = function () { const r = ht.apply(this, arguments); if (!this._m2Busy && this.m2Open) this.hideM2(); return r; };
  /* retour à l'accueil : le menu « Multijoueur » d'où l'on vient ; premier lancement : bienvenue */
  const st = G.showTitle;
  G.showTitle = function () {
    if (this.m2Open) this.hideM2();
    if (Defi.incoming) { this.hub = null; this.showM2('defi'); return; }          // défi reçu par un lien (15zzzg-defi.js) : avant la bienvenue et le tutoriel
    if (this.hub === 'multi') { this.showM2('multi'); return; }
    let seen = false; try { seen = !!localStorage.getItem('ovalia.welcome.v1'); } catch (e) { seen = true; }
    if (!seen && !this._welcome0 && Online.cfg && !Online.me && !Online.guest && !this.root.meta.tuto && !/[?&]menu=0/.test(location.search)) {
      this._welcome0 = true; this._welcome = true; this._tutoAsked = true;
      st.apply(this, arguments); this.showM2('welcome'); return;
    }
    const r = st.apply(this, arguments); this.homeBar(); return r;
  };
  /* le premier lancement passe par « Bienvenue » : les écrans de compte y reviennent */
  const go0 = G.m2Act;
  G.m2Act = function (k, v, el) {
    if (k === 'go' && this.m2Scr === 'welcome') { this.showM2(v, () => this.showM2('welcome')); return; }
    return go0.call(this, k, v, el);
  };
  /* « Créer mon pilote » des classements : l'écran du compte */
  const qa = G.quickAct;
  G.quickAct = function (a, el) {
    if (a === 'tab:online') { const tab = this.qTab; this.showM2(Online.me ? 'account' : 'signup', () => this.showQuick(tab)); return; }
    return qa.call(this, a, el);
  };
  /* rejoindre par un lien ?room=CODE */
  let rc = ''; try { rc = roomCodeIn(new URLSearchParams(location.search).get('room') || ''); } catch (e) { rc = ''; }
  if (roomCodeOk(rc)) G._roomLink = rc;
  Social.start();
}

Object.assign(I18N.en, {
  'Pseudo ou mot de passe incorrect.': 'Wrong name or password.', 'Trop d\'essais : réessaie dans 15 minutes.': 'Too many tries: try again in 15 minutes.',
  'Mot de passe : de 10 à 72 caractères (les anciens mots de passe de 6 caractères restent valables pour se connecter).': 'Password: 10 to 72 characters (old 6-character passwords still work to log in).', 'Mot de passe incorrect.': 'Wrong password.', 'Les deux mots de passe ne sont pas les mêmes.': 'The two passwords do not match.',
  'Ce pilote a déjà un mot de passe : connecte-toi.': 'This driver already has a password: log in.', 'Ce pilote n\'a pas encore de mot de passe.': 'This driver has no password yet.',
  'Pseudo ou code de secours incorrect.': 'Wrong name or recovery code.', 'Un compte se supprime avec son mot de passe.': 'An account is deleted with its password.',
  'Aucun pilote ne porte ce pseudo.': 'No driver has this name.', 'C\'est ton propre pseudo !': 'That is your own name!', 'Tu as déjà 200 amis.': 'You already have 200 friends.',
  'Vous n\'êtes pas (encore) amis.': 'You are not friends (yet).', 'Ce salon n\'existe plus.': 'This room no longer exists.',
  'Invité': 'Guest', 'Tu as été déconnecté : reconnecte-toi.': 'You were logged out: log in again.',
  '{n} t\'invite dans son salon : réponds après la course': '{n} invites you to their room: answer after the race', '{n} t\'invite dans son salon': '{n} invites you to their room',
  'Rejoindre': 'Join', 'Plus tard': 'Later', 'Veut être ton ami': 'Wants to be your friend', 'Demande envoyée': 'Request sent', 'Hors ligne · vu {w}': 'Offline · seen {w}', 'Hors ligne': 'Offline',
  'Dans le salon {c}': 'In room {c}', 'Dans un salon': 'In a room', 'En course': 'Racing', 'Joue en solo': 'Playing solo', 'Dans les menus': 'In the menus',
  'Retour': 'Back', 'Amis': 'Friends', '{n} en ligne': '{n} online', 'Messages, {n} nouveaux': 'Messages, {n} new', 'Messages': 'Messages', 'Mon compte': 'My account',
  'Compte · synchronisé': 'Account · synced', 'Compte': 'Account', 'Compte sans mot de passe (ancien)': 'Account without a password (legacy)', 'Invité · créer un compte': 'Guest · create an account',
  '{n} amis en ligne': '{n} friends online', '{n} ami en ligne': '{n} friend online',
  'Garder la partie de cet appareil': 'Keep this device\'s game', 'Ta carrière, tes records, ta livrée et tes réglages passent dans le compte.': 'Your career, records, livery and settings move into the account.',
  'IMPORTANT · MONTRÉ UNE SEULE FOIS': 'IMPORTANT · SHOWN ONLY ONCE', 'Ton code de secours': 'Your recovery code',
  'Note-le ou fais une capture : il te rend ton compte si tu oublies ton mot de passe.': 'Write it down or take a screenshot: it gives your account back if you forget your password.',
  'C\'est noté': 'Got it', 'Ce que ton compte garde, partout': 'What your account keeps, everywhere', 'Carrières et saisons': 'Careers and seasons', 'Records et fantômes': 'Records and ghosts',
  'Livrée et garage': 'Livery and garage', 'Amis et invitations': 'Friends and invites', 'Pas d\'e-mail demandé. Pseudo : 2 à 20 caractères : lettres (accents acceptés), chiffres, espaces, points, tirets, apostrophes ou _ — commence par une lettre ou un chiffre.': 'No e-mail needed. Name: 2 to 20 characters: letters (accents allowed), digits, spaces, dots, dashes, apostrophes or _ — starts with a letter or a digit.',
  'Ovales, circuits, karting, rallycross et drift': 'Ovals, circuits, karting, rallycross and drift', 'Bienvenue ! Comment veux-tu jouer ?': 'Welcome! How do you want to play?',
  'Tu pourras changer d\'avis à tout moment : un invité peut créer son compte plus tard, sans rien perdre.': 'You can change your mind any time: a guest can create an account later without losing anything.',
  'CRÉER UN COMPTE': 'CREATE AN ACCOUNT', 'CONSEILLÉ': 'RECOMMENDED', 'Ta partie sauvegardée et retrouvée sur tous tes appareils. Un pseudo et un mot de passe, sans e-mail.': 'Your game saved and found on all your devices. A name and a password, no e-mail.',
  'SE CONNECTER': 'LOG IN', 'Tu as déjà un compte : retrouve ta carrière, tes records et tes amis.': 'You already have an account: get your career, records and friends back.',
  'JOUER EN INVITÉ': 'PLAY AS GUEST', 'Tout de suite, sans mot de passe. Ta partie reste sur cet appareil, et tu peux quand même courir en ligne avec tes amis.': 'Right away, no password. Your game stays on this device, and you can still race online with your friends.',
  'Ton pseudo d\'invité': 'Your guest name', 'JOUER': 'PLAY', 'Pilote': 'Driver', 'CRÉER TON COMPTE': 'CREATE YOUR ACCOUNT',
  'Compte créé : bienvenue, {n} !': 'Account created: welcome, {n}!', 'Ta partie est maintenant dans ton compte, à reprendre sur un autre appareil.': 'Your game is now in your account, to pick up on another device.',
  'Ta partie de cet appareil reste ici ; ton compte part de zéro en ligne.': 'This device\'s game stays here; your account starts from scratch online.',
  'Ce pseudo est libre': 'This name is free', 'Ce pseudo est déjà pris': 'This name is taken', 'De 2 à 20 lettres, chiffres, espaces, points ou tirets': '2 to 20 letters, digits, spaces, dots or dashes',
  'Ton pilote en ligne {n} devient un compte : garde ton pseudo ou changes-en, et choisis un mot de passe.': 'Your online driver {n} becomes an account: keep your name or change it, and pick a password.',
  'Pseudo': 'Name', 'Mot de passe': 'Password', 'Le même, encore une fois': 'The same, once more', 'Afficher le mot de passe': 'Show password', 'Cacher le mot de passe': 'Hide password', 'AJOUTER LE MOT DE PASSE': 'ADD THE PASSWORD', 'CRÉER MON COMPTE': 'CREATE MY ACCOUNT',
  'Déjà un compte ?': 'Already have an account?', 'Se connecter': 'Log in', 'AJOUTER UN MOT DE PASSE': 'ADD A PASSWORD',
  'Connecté : bonjour, {n} !': 'Logged in: hello, {n}!', 'Ta partie en ligne (envoyée {w}) : {l}.': 'Your online game (uploaded {w}): {l}.', 'Laquelle veux-tu garder sur cet appareil ?': 'Which one do you want on this device?',
  'RÉCUPÉRER MA PARTIE EN LIGNE': 'DOWNLOAD MY ONLINE GAME', 'GARDER CELLE DE CET APPAREIL': 'KEEP THIS DEVICE\'S GAME', '« Garder celle de cet appareil » la met en ligne à la place de l\'autre.': '"Keep this device\'s game" uploads it in place of the other one.',
  'Ton pilote en ligne actuel ({n}) sera oublié sur cet appareil : note son code personnel avant, dans Mon compte.': 'Your current online driver ({n}) will be forgotten on this device: write down its personal code first, in My account.',
  'Mot de passe oublié ?': 'Forgot your password?', 'Ancien pilote en ligne ?': 'Older online driver?',
  'Tu avais un pilote avec un code personnel (26 lettres et chiffres) : entre-le pour le retrouver, puis ajoute-lui un mot de passe.': 'You had a driver with a personal code (26 letters and digits): enter it to get it back, then add a password to it.',
  'Pas encore de compte ?': 'No account yet?', 'Créer un compte': 'Create an account', 'MOT DE PASSE OUBLIÉ': 'FORGOT PASSWORD',
  'C\'est réglé : nouveau mot de passe enregistré.': 'Done: new password saved.', 'Ton ancien code de secours ne marche plus : voici le nouveau.': 'Your old recovery code no longer works: here is the new one.',
  'Code de secours': 'Recovery code', 'Nouveau mot de passe': 'New password', 'CHANGER LE MOT DE PASSE': 'CHANGE THE PASSWORD', 'Le code de secours': 'The recovery code',
  '16 lettres et chiffres, montrés une seule fois à la création du compte. Sans lui, un mot de passe oublié ne peut pas être changé : il n\'y a pas d\'e-mail.': '16 letters and digits, shown only once when the account is created. Without it, a forgotten password cannot be changed: there is no e-mail.',
  'MON COMPTE': 'MY ACCOUNT', 'Mes amis': 'My friends', 'Compte OVALIA': 'OVALIA account', 'Invité · ta partie reste sur cet appareil': 'Guest · your game stays on this device', 'Modifier la livrée': 'Edit livery',
  'courses': 'races', 'victoires': 'wins', 'podiums': 'podiums', 'tours': 'laps', 'Ta carte de pilote est visible par tes amis et dans les salons.': 'Your driver card is visible to your friends and in rooms.',
  'Crée ton compte': 'Create your account', 'Ta partie sauvegardée et retrouvée sur tous tes appareils, des amis, des invitations. Un pseudo et un mot de passe, sans e-mail.': 'Your game saved and found on all your devices, friends, invites. A name and a password, no e-mail.',
  'Pseudo d\'invité': 'Guest name', 'Affiché dans les salons en ligne': 'Shown in online rooms', 'Changer': 'Change', 'automatique après chaque course': 'automatic after each race', 'Synchroniser': 'Sync',
  'Nouveau pseudo': 'New name', 'De 10 à 72 caractères': '10 to 72 characters', 'Mot de passe actuel': 'Current password', 'Changer le mot de passe': 'Change the password',
  'Sert si tu oublies ton mot de passe': 'For when you forget your password', 'Nouveau code': 'New code', 'L\'ancien code ne marchera plus.': 'The old code will stop working.', 'Ton mot de passe': 'Your password',
  'Cet appareil': 'This device', 'Connecté · ta partie reste aussi sur cet appareil': 'Logged in · your game also stays on this device', 'Se déconnecter': 'Log out',
  'Ajoute-le pour faire de ton pilote un vrai compte': 'Add one to turn your driver into a real account', 'Ajouter': 'Add', 'Il retrouve ton pilote sur un autre appareil. Garde-le pour toi.': 'It brings your driver back on another device. Keep it to yourself.',
  'Afficher': 'Show', 'Le pilote reste en ligne : sans ton code, tu ne pourras plus le retrouver.': 'The driver stays online: without your code you cannot get it back.', 'Oublier': 'Forget',
  'Supprimer mon compte': 'Delete my account', 'Efface ton pilote, tes temps et ta sauvegarde en ligne. Ta partie sur cet appareil reste.': 'Erases your driver, times and online save. Your game on this device stays.', 'Supprimer': 'Delete',
  'Mot de passe changé.': 'Password changed.', 'Déconnecté : ta partie reste sur cet appareil.': 'Logged out: your game stays on this device.',
  'AMIS': 'FRIENDS', 'Des amis, des invitations': 'Friends and invites', 'Avec un compte, ajoute tes amis par leur pseudo : tu vois qui est en ligne, tu les invites dans ton salon en un clic, et tu sais quand ils battent ton temps.': 'With an account, add your friends by name: see who is online, invite them to your room in one click, and know when they beat your time.',
  'Mes amis · {n}': 'My friends · {n}', 'Demandes · {n}': 'Requests · {n}', 'Ajouter un ami': 'Add a friend', 'Son pseudo': 'Their name', 'Envoyer la demande': 'Send request',
  'Accepter': 'Accept', 'Refuser': 'Decline', 'Inviter': 'Invite', 'Retirer ?': 'Remove?', 'Chargement…': 'Loading…', 'Aucune demande en attente.': 'No pending request.', 'Pas encore d\'amis : ajoute-les par leur pseudo.': 'No friends yet: add them by name.',
  'MESSAGES': 'MESSAGES', '{n} nouveaux': '{n} new', '{n} nouveau': '{n} new', 'Aucun message pour l\'instant.': 'No messages yet.',
  '{n} a battu ton temps au contre-la-montre : {t} en {s}': '{n} beat your time trial: {t} in {s}', 'Courir contre son fantôme': 'Race their ghost',
  '{n} veut être ton ami': '{n} wants to be your friend', '{n} a accepté ta demande d\'ami': '{n} accepted your friend request',
  'Vous êtes amis, {n} et toi !': 'You and {n} are friends!', 'Demande envoyée à {n}.': 'Request sent to {n}.', 'Invitation envoyée.': 'Invite sent.'
});

/* textes confiance/vie privée/modération (31 décembre 2026) */
Object.assign(I18N.en, {
  'Tu pourras changer d\'avis à tout moment. Un invité peut créer son compte plus tard en gardant sa partie ; se connecter à un compte existant peut en revanche demander de choisir entre la partie de cet appareil et celle en ligne.':
    'You can change your mind any time. A guest can create an account later and keep their game; logging into an existing account may ask you to choose between this device\'s game and the online one.',
  'Tout de suite, sans mot de passe. Ta partie reste sur cet appareil ; en course en ligne, ton pseudo, tes messages et ton adresse IP sont visibles des autres joueurs du salon.':
    'Right away, no password. Your game stays on this device; in online races, your username, messages and IP address are visible to the other players in the room.',
  'En ligne, les autres joueurs voient ton pseudo et ton adresse IP. Ne partage jamais d\'informations personnelles. Si tu es mineur, parles-en à un parent.':
    'Online, other players see your username and IP address. Never share personal information. If you are a minor, talk to a parent.',
  'Vie privée : ce qui est gardé et envoyé': 'Privacy: what is kept and sent', 'Vie privée': 'Privacy', 'VIE PRIVÉE': 'PRIVACY', 'Lire': 'Read',
  'De 10 à 72 caractères. Sans e-mail : le code de secours montré ensuite est le seul moyen de récupérer le compte.':
    'At least 10 characters. No e-mail: the rescue code shown next is the only way to recover the account.',
  'Le compte garde sur le serveur : pseudo, empreinte du mot de passe, amis, présence, temps, et ta partie si tu la gardes ci-dessous (envoi automatique ensuite, coupable dans Mon compte).':
    'The account keeps on the server: username, password hash, friends, presence, times, and your game if you keep it below (auto-upload afterwards, can be turned off in My account).',
  'De 10 à 72 caractères pour un nouveau mot de passe': '10 to 72 characters for a new password',
  'Mode invisible': 'Invisible mode', 'Tes amis te voient hors ligne ; tu ne reçois plus les invitations en direct.': 'Your friends see you offline; you no longer receive live invitations.',
  'Ce qui est gardé sur cet appareil, sur le serveur, et vu par les autres joueurs.': 'What is kept on this device, on the server, and seen by other players.',
  'En ligne, ton pseudo et ton adresse IP sont visibles des autres joueurs du salon.': 'Online, your username and IP address are visible to the other players in the room.',
  'Joueurs bloqués': 'Blocked players', 'Débloquer {n}': 'Unblock {n}',
  '<b>Sans compte et sans en ligne</b> : ta partie reste dans ton navigateur, rien n\'est envoyé à un serveur de jeu.':
    '<b>No account, no online play</b>: your game stays in your browser, nothing is sent to a game server.',
  '<b>Avec un compte</b> : pseudo, empreinte du mot de passe (jamais en clair), code de secours (empreinte), appareils connectés, amis, messages système, présence, temps et fantômes, et ta partie si l\'envoi automatique est activé, sont gardés sur le serveur du jeu (Supabase). Aucun e-mail, aucune publicité.':
    '<b>With an account</b>: username, password hash (never plain), rescue code (hash), connected devices, friends, system messages, presence, times and ghosts, and your game if auto-upload is on, are kept on the game server (Supabase). No e-mail, no ads.',
  '<b>En course en ligne</b> (compte ou invité) : les autres joueurs du salon voient ton pseudo, ta livrée, tes messages et ton <b>adresse IP</b> (connexion directe entre navigateurs). Des serveurs de Google et Cloudflare aident à établir la connexion et voient aussi ton adresse IP.':
    '<b>In online races</b> (account or guest): other players in the room see your username, livery, messages and your <b>IP address</b> (direct browser-to-browser connection). Google and Cloudflare servers help set up the connection and also see your IP address.',
  '<b>Discussion</b> : messages tout faits dans les salons publics, texte libre seulement avec un code de salon (quiconque a le code ou le lien peut entrer). Un filtre masque insultes et coordonnées, sans être parfait. Tu peux masquer la discussion, bloquer et signaler un joueur.':
    '<b>Chat</b>: preset messages in public rooms, free text only with a room code (anyone with the code or link can join). A filter masks insults and contact details, without being perfect. You can hide chat, block and report a player.',
  '<b>Tes choix</b> : jouer sans compte ; couper l\'envoi automatique et passer en mode invisible dans Mon compte ; exporter ta partie (Réglages → Partie, sans le compte ni les replays) ; supprimer ton compte en ligne (Mon compte) ; tout effacer sur cet appareil (Réglages → Partie), ce qui n\'efface pas le compte en ligne.':
    '<b>Your choices</b>: play without an account; turn off auto-upload and use invisible mode in My account; export your game (Settings → Game, without account or replays); delete your online account (My account); erase everything on this device (Settings → Game), which does not delete the online account.',
  '<b>Si tu es mineur</b> : parles-en à un parent, ne donne jamais ton vrai nom, ton école, ton adresse ou ton numéro, et bloque tout joueur qui te met mal à l\'aise.':
    '<b>If you are a minor</b>: talk to a parent, never give your real name, school, address or number, and block any player who makes you uncomfortable.',
  'Commandes, règles de course, stands, carrière, en ligne et tes données': 'Controls, race rules, pits, career, online and your data',
  'Exporter ta partie (carrières, réglages, trophées, circuits créés ; ni le compte en ligne, ni les replays) ou importer une copie : confirmation demandée avant tout remplacement.':
    'Export your game (careers, settings, trophies, created tracks; not the online account, not replays) or import a copy: confirmation is asked before anything is replaced.',
  'Efface sur cet appareil : carrières, trophées, livrée, réglages, replays, pseudo d\'invité et session connectée. Ton compte et ta sauvegarde en ligne ne sont pas effacés (Mon compte → Supprimer mon compte).':
    'Erases on this device: careers, trophies, livery, settings, replays, guest username and logged-in session. Your account and online save are not erased (My account → Delete my account).',
  'Les outils, polices, pictogrammes, personnages et voix utilisés par le jeu, avec leurs licences.':
    'The tools, fonts, icons, characters and voices used by the game, with their licences.',
  'Données de cet appareil effacées et session déconnectée. Ton compte en ligne, lui, existe toujours.':
    'This device\'s data erased and session logged out. Your online account still exists.',
  'Sauvegarde abîmée (somme de contrôle fausse) : rien n\'a été modifié': 'Damaged save (checksum mismatch): nothing was changed',
  'Import impossible : le navigateur a refusé d\'écrire (stockage plein ou bloqué). Ta partie actuelle est intacte.':
    'Import impossible: the browser refused to write (storage full or blocked). Your current game is intact.',
  'Sauvegarde importée. Une copie de l\'ancienne partie reste sur cet appareil.': 'Save imported. A copy of the previous game remains on this device.',
  '{n} carrière(s) au-delà de la limite de 60 n\'ont pas été reprises.': '{n} career(s) beyond the limit of 60 were not imported.',
  'Importer cette sauvegarde ?': 'Import this save?',
  'Elle contient {c} carrière(s), {t} trophée(s) et {k} circuit(s) créé(s).': 'It contains {c} career(s), {t} trophy(ies) and {k} created track(s).',
  'Elle remplace ta partie actuelle ({c} carrière(s)). Une copie de l\'ancienne partie est gardée sur cet appareil.':
    'It replaces your current game ({c} career(s)). A copy of the previous game is kept on this device.',
  'IMPORTER ET REMPLACER': 'IMPORT AND REPLACE', 'ANNULER': 'CANCEL',
  'Import annulé : rien n\'a été modifié': 'Import cancelled: nothing was changed',
  'En ligne et tes données': 'Online and your data',
  '<b>Sans compte</b> : ta partie reste dans ton navigateur. <b>Avec un compte</b> : pseudo, amis, présence, temps et (si l\'envoi automatique est activé) ta partie sont gardés sur le serveur du jeu. Détail : Mon compte → Vie privée.':
    '<b>No account</b>: your game stays in your browser. <b>With an account</b>: username, friends, presence, times and (if auto-upload is on) your game are kept on the game server. Details: My account → Privacy.',
  '<b>En course en ligne</b>, les autres joueurs du salon voient ton pseudo, tes messages et ton adresse IP. Ne partage jamais d\'informations personnelles. Salons publics : messages tout faits ; salon avec code : texte libre, quiconque a le code ou le lien peut entrer.':
    '<b>In online races</b>, other players in the room see your username, messages and IP address. Never share personal information. Public rooms: preset messages; code rooms: free text, anyone with the code or link can join.',
  '<b>Quelqu\'un te gêne ?</b> Dans le salon : Bloquer (ses messages et invitations sont masqués), ⚑ pour signaler un message, et tu peux masquer toute la discussion. Mode invisible : Mon compte.':
    '<b>Someone bothering you?</b> In the room: Block (their messages and invitations are hidden), ⚑ to report a message, and you can hide the whole chat. Invisible mode: My account.',
  '<b>Ta partie</b> : exporte-la dans Réglages → Partie pour garder une copie (le compte et les replays ne sont pas dedans). Tout effacer sur cet appareil ne supprime pas ton compte en ligne.':
    '<b>Your game</b>: export it in Settings → Game to keep a copy (account and replays are not included). Erasing everything on this device does not delete your online account.',
  'Sauvegarde indisponible : la progression ne sera pas conservée. Exporte ta partie depuis Réglages → Partie.':
    'Saving unavailable: progress will not be kept. Export your game from Settings → Game.',
  'Fichier téléchargé (partie seulement : ni le compte en ligne, ni les replays). Le texte est aussi dans la zone ci-dessous.':
    'File downloaded (game only: not the online account, not replays). The text is also in the box below.',
  'Course invalidée : {n} (l\'hôte), {w}. Cette course ne compte pas.': 'Race invalidated: {n} (the host), {w}. This race does not count.',
  'Course invalidée : {n} (l\'hôte), {w}.': 'Race invalidated: {n} (the host), {w}.',
  'Course invalidée pour {n} : {w}': 'Race invalidated for {n}: {w}',
  'corps, peaux et cheveux des personnages': 'character bodies, skins and hair',
  'voix enregistrées de l\'ingénieur et des commentateurs': 'recorded engineer and commentator voices',
  'code du jeu': 'game code'
});

Object.assign(I18N.en, {
  'Fusée': 'Rocket', 'Éclair': 'Lightning', 'Comète': 'Comet', 'Tornade': 'Tornado',
  'Proposer un autre pseudo': 'Suggest another name',
  'Ce pseudo est gardé sur cet appareil. Tu peux le changer ici ou plus tard dans Mon compte.': 'This name is kept on this device. You can change it here or later in My account.',
  'Choisis un pseudo, ou touche le dé pour en proposer un.': 'Pick a name, or tap the dice to get a suggestion.',
  'Langue': 'Language'
});          // B5/B9 (deuxième passe volet B)

Object.assign(I18N.en, { '2 à 20 caractères : lettres (accents acceptés), chiffres, espaces, points, tirets, apostrophes ou _ — commence par une lettre ou un chiffre': '2 to 20 characters: letters (accents allowed), digits, spaces, dots, dashes, apostrophes or _ — starts with a letter or a digit' });

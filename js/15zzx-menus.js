'use strict';
/* =====================================================================================================================
   REFONTE DES MENUS (2/2) : « Multijoueur », salons publics, le salon refait
   (places en couleur, invitations, discussion), « Modifier la course » pour l'hôte et la revanche aux résultats.

   - Accueil : ta voiture, « Continuer », la barre des menus (15h-menus.js), et en haut le profil, les amis en ligne, les messages.
   - Multijoueur (calque #m2) : partie rapide, jouer avec des amis, salons publics, à deux sur cet écran, rejoindre par code.
   - Le salon : jusqu'à 8 places (couleur et numéro de chacun), l'IA complète la grille, discussion (messages tout faits
     partout ; texte libre seulement dans un salon avec code, avec le code), lien à partager (?room=CODE).
   Revenir d'un écran ouvert depuis « Multijoueur » ramène à ce menu (Game.hub), pas à l'accueil.
   ===================================================================================================================== */
const NET_QUICK = [['gg', 'GG'], ['rdy', 'Prêt !'], ['wait', 'Attendez-moi'], ['gl', 'Bonne course'], ['rem', 'Revanche ?'], ['hi', 'Salut !']];
const netQuickTxt = (q) => { const x = NET_QUICK.find((y) => y[0] === q); return x ? T(x[1]) : ''; };
const netChatSan = (t) => String(t || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
const netHex = (c) => '#' + ((c | 0) >>> 0).toString(16).padStart(6, '0').slice(-6);

/* ---------- modération minimale de la discussion (client) ----------
   Le texte libre n'existe que dans les salons « avec le code ». Trois garde-fous, sans changer le protocole :
   1. un filtre masque les insultes connues (FR/EN, variantes avec accents/chiffres/répétitions) et les
      coordonnées personnelles (e-mail, téléphone, lien) — à l'envoi, au relais de l'hôte et à la réception,
      donc aussi face à un client plus ancien. Aucun filtre n'est parfait : il ne remplace ni le blocage ni le signalement ;
   2. bloquer un joueur (par pseudo, gardé sur l'appareil) masque ses messages et ses invitations ;
   3. signaler garde le message sur l'appareil et tente l'envoi au serveur (fonction ovalia_report,
      docs/supabase/ovalia-5-moderation.sql, à appliquer par l'auteur) ; l'écran dit honnêtement si l'envoi a eu lieu. */
const NET_BAD = new Set(('merde putain connard connasse salope salaud enculé encule bâtard batard pédé pede tapette nègre negre bougnoule youpin chinetoque débile debile crétin cretin abruti fdp ntm con cul pute chienne enfoiré enfoire bordel couille couilles bite chatte nichons ' +
  'fuck fucking shit bitch bastard asshole dickhead faggot nigger nigga retard whore slut cunt motherfucker pussy dick cock').split(' '));
const NET_BAD_STEM = ['connard', 'encul', 'salope', 'putain', 'bougnoule', 'fuck', 'bitch', 'nigg', 'faggot', 'motherfuck'];
const netNorm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[013457@$]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', '$': 's' }[c])).replace(/[^a-z0-9]/g, '');
const netSqueeze = (t) => t.replace(/(.)\1{2,}/g, '$1$1');
const netSqueeze1 = (t) => t.replace(/(.)\1+/g, '$1');
const NET_BAD1 = new Set([...NET_BAD].map((w) => netSqueeze1(netNorm(w))));
const netBadWord = (w) => { const n = netSqueeze(netNorm(w)); return !!n && (NET_BAD.has(n) || NET_BAD1.has(netSqueeze1(n)) || NET_BAD_STEM.some((x) => n.startsWith(x))); };
const netFilter = (t) => {
  let x = String(t || '');
  const flat = ' ' + x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ') + ' ';
  if (/ (kill yourself|tue toi|va mourir|je vais te tuer|i will kill you) /.test(flat)) return '***';
  /* contournements vus à l'audit : domaine nu (« exemple.fr », « discord.gg/abc ») et
     adresse postale (« 12 rue des Lilas »). Le domaine exige le point collé et une extension
     courante, pour ne pas masquer les phrases ordinaires. */
  x = x.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '***').replace(/(?:https?:\/\/|www\.)\S+/gi, '***')
    .replace(/\b[\w-]+\.(?:fr|com|gg|net|io|org|me|tv|xyz|info|site|online|link|app|dev|be|ch|ca|eu)\b(?:\/[\w\-./?=&%#]*)?/gi, '***')
    .replace(/\b\d{1,4}\s+(?:rue|avenue|boulevard|impasse|allée|allee|chemin|place|quai)\s+(?:des\s+|du\s+|de\s+la\s+|de\s+l'|d')?[A-ZÀ-Þ][\wÀ-ÿ'-]*/g, '***')
    .replace(/(?:\+33|0033|0)\s*[1-9](?:[\s.-]*\d{2}){4}/g, '***');
  const parMot = (s) => s.replace(/[^\s]+/g, (w) => {
    if (netBadWord(w)) return '***';
    const parts = w.split(/[^A-Za-zÀ-ÿ0-9]+/).filter(Boolean);
    return parts.length > 1 && parts.some(netBadWord) ? '***' : w;
  });
  x = parMot(x);
  /* lettres espacées (« c o n n a r d ») : on recolle les suites d'au moins 4 lettres seules
     et on repasse le filtre par mot sur le résultat. */
  const recolle = x.replace(/(?:\b\w[ \t._-]){3,}\w\b/g, (m) => m.replace(/[ \t._-]/g, ''));
  return recolle === x ? x : parMot(recolle);
};
const netStore = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
const netStoreSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* pour cette visite */ } };
const netBlockedList = () => { const l = netStore('ovalia.blocked.v1', []); return Array.isArray(l) ? l.filter((x) => x && x.n) : []; };
const netBlocked = (name, id) => { const n = netNorm(name); return !!n && netBlockedList().some((x) => netNorm(x.n) === n || (id && x.id && String(x.id) === String(id))); };
/* blocage : local tout de suite (messages masqués sur cet appareil), et tenté côté serveur
   (ovalia_block, docs/supabase/ovalia-5-moderation.sql) pour couper aussi demandes d'ami et
   invitations. Tant que le SQL n'est pas appliqué par l'auteur, l'appel échoue sans bruit et
   le blocage reste local : les écrans le disent (Réglages → En ligne, vie privée). */
const netBlockServer = (name, on) => {
  try { if (typeof Online !== 'undefined' && Online.me && Online.rpc) Online.rpc('ovalia_block', { p_secret: Online.me.s, p_name: name, p_on: !!on }).catch(() => {}); } catch (e) { /* hors ligne */ }
};
const netBlock = (name, id) => { const n = String(name || '').slice(0, 24); if (!n || netBlocked(n, id)) return false; const l = netBlockedList(); l.push({ n, id: id ? String(id).slice(0, 40) : '' }); netStoreSet('ovalia.blocked.v1', l.slice(-100)); netBlockServer(n, true); return true; };
const netUnblock = (name) => { const n = netNorm(name), l = netBlockedList().filter((x) => netNorm(x.n) !== n); netStoreSet('ovalia.blocked.v1', l); netBlockServer(String(name || ''), false); };
/* signalement : toujours gardé sur l'appareil ; envoyé au serveur seulement si la fonction existe là-bas */
const netReport = async (name, text, room) => {
  const r = { at: new Date().toISOString(), n: String(name || '').slice(0, 24), x: String(text || '').slice(0, 80), room: String(room || '').slice(0, 8) };
  const l = netStore('ovalia.reports.v1', []); if (Array.isArray(l)) { l.push(r); netStoreSet('ovalia.reports.v1', l.slice(-50)); }
  if (typeof Online !== 'undefined' && Online.cfg && Online.me) {
    try { await Online.rpc('ovalia_report', { p_secret: Online.me.s, p_name: r.n, p_text: r.x, p_room: r.room }); return true; } catch (e) { return false; }
  }
  return false;
};

const netPingTxt = (ms) => (!ms ? '' : ms < 60 ? T('connexion excellente') : ms < 120 ? T('connexion bonne') : ms < 250 ? T('connexion moyenne') : T('connexion faible'));

/* ---------- discussion du salon ---------- */
Object.assign(NetRoom, {
  chat: [], _chatT: new Map(),
  chatAdd(o) { if (o.id && o.id !== this.self && netBlocked(o.n, o.id)) return; if (o.x) o = Object.assign({}, o, { x: netFilter(o.x) }); this.chat.push(Object.assign({ at: Date.now() }, o)); if (this.chat.length > 40) this.chat.splice(0, this.chat.length - 40); this.redraw(); },
  /* un message de soi : l'hôte le relaie à tous ; un invité l'envoie à l'hôte */
  say2(q, x) {
    if (!this.on) return;
    const m = { t: 'chat' }; if (q) { if (!netQuickTxt(q)) return; m.q = q; } else { x = netFilter(netChatSan(x)); if (!x || this.pub) return; m.x = x; }
    const now = Date.now(); if (now - (this._mine || 0) < 500) return; this._mine = now;
    if (this.host) this.chatOut(Object.assign({ id: this.self, n: netName() }, m));
    else if (this.hostPeer) this.hostPeer.send(m);
  },
  chatOut(m) { for (const P of this.peers.values()) if (P.hi) P.p.send(m); this.chatAdd({ id: m.id, n: m.n, q: m.q, x: m.x }); },
  /* qui arrive, qui s'en va : une ligne dans la discussion */
  roomDiff() {
    const ids = new Map(this.list.map((x) => [x.id, x.n])), was = this._ids || (this.host ? new Map([[this.self, netName()]]) : null);
    this._ids = ids; if (!was) return;
    for (const [id, n] of ids) if (!was.has(id) && id !== this.self) this.chat.push({ at: Date.now(), sys: T('{n} a rejoint le salon', { n }) });
    for (const [id, n] of was) if (!ids.has(id)) this.chat.push({ at: Date.now(), sys: T('{n} a quitté le salon', { n }) });
  }
});
{
  const R0 = NetRoom;
  const rs = R0.reset; R0.reset = function () { const r = rs.apply(this, arguments); this.chat = []; this._ids = null; this._chatT = new Map(); return r; };
  /* la couleur et le numéro de chacun voyagent avec la liste des pilotes */
  const rm = R0.roomMsg;
  R0.roomMsg = function () {
    const m = rm.call(this), me = netPaint(Game);
    for (const x of m.pl) { const P = this.peers.get(x.id), p = x.h ? me : P && P.paint; if (p) { x.c = p.b; x.num = p.num; } }
    m.hn = netName();
    if (m.st === 'race' && NetRace.ended) m.st = 'lobby';          // course finie pour tous : ceux qui reviennent au salon peuvent se dire prêts
    return m;
  };
  const sr = R0.sendRoom; R0.sendRoom = function () { if (this.on && this.host) { this.list = this.roomMsg().pl; this.roomDiff(); } return sr.apply(this, arguments); };
  const hm = R0.hostMsg;
  R0.hostMsg = function (P, m) {
    if (m && m.t === 'chat') {
      if (!P.hi) return;
      const now = Date.now(); if (now - (this._chatT.get(P.id) || 0) < 450) return; this._chatT.set(P.id, now);
      const o = { t: 'chat', id: P.id, n: P.n };
      if (m.q && netQuickTxt(m.q)) o.q = m.q; else if (m.x && !this.pub) { o.x = netFilter(netChatSan(m.x)); if (!o.x) return; } else return;
      this.chatOut(o); return;
    }
    if (m && m.t === 'rdy' && P.hi && P.ready !== !!m.r && m.r && !this.locked()) { P.ready = true; this.sendRoom(); return; }
    return hm.call(this, P, m);
  };
  const gm = R0.guestMsg;
  R0.guestMsg = function (m) {
    if (m && m.t === 'chat') { const q = m.q && netQuickTxt(m.q) ? m.q : null, x = q ? null : netFilter(netChatSan(m.x)); if (!q && !x) return; this.chatAdd({ id: String(m.id || '').slice(0, 40), n: netNameSan(m.n), q, x }); return; }
    if (m && m.t === 'room') {
      this._redrawOff = true;
      try { gm.call(this, m); } finally { this._redrawOff = false; }
      this.hostName = netNameSan(m.hn || (Array.isArray(m.pl) && m.pl.find((x) => x && x.h) || {}).n);
      if (Array.isArray(m.pl)) for (const x of this.list) { const o = m.pl.find((y) => y && String(y.id).slice(0, 40) === x.id); if (o) { x.c = Number.isInteger(o.c) && o.c >= 0 && o.c <= 0xffffff ? o.c : null; x.num = clamp(o.num | 0, 0, 99); } }
      const me = this.list.find((x) => x.id === this.self); if (me) this.ready = !!me.r;          // l'hôte a changé la course : il faut se redire prêt
      this.roomDiff(); this.redraw(); return;
    }
    return gm.call(this, m);
  };
  /* le salon se redessine là où il est affiché */
  const rdw = R0.redraw;
  R0.redraw = function () {
    if (this._redrawOff) return;
    const G = Game;
    if (G.m2Open && ['multi', 'pubs', 'room', 'edit'].includes(G.m2Scr)) { G.m2Redraw(); return; }
    return rdw.apply(this, arguments);
  };
  /* partie rapide : « recherche » affichée pendant qu'on écoute les salons publics */
  Lobby.quick = async function () {
    if (R0.on || R0.busy) return;
    R0.busy = 'find'; Online.msg = null; R0.redraw();
    try { if (!this.watch) { await this.start(); await new Promise((r) => setTimeout(r, 900)); } } finally { R0.busy = ''; }          // les hôtes répondent à la demande en moins d'une seconde
    const free = this.rooms().filter((m) => m.s === 'lobby' && m.p < m.m);
    if (free.length) R0.join(free[0].c); else R0.create(true);
  };
  /* invitation en attente (ami invité avant d'avoir un salon) : elle part dès que le salon existe */
  const cr = R0.create;
  R0.create = async function () {
    const r = await cr.apply(this, arguments);
    const G = Game, f = G.pendingInv; G.pendingInv = null;
    if (f && this.on && this.host) G.sendInvite(f).then(() => G.toast(T('Invitation envoyée.'), 1600), (e) => G.toast(Online.say(e), 2200));
    return r;
  };
}

/* ---------- les écrans ---------- */
const mBtn = (k, title, sub, cls) => '<div class="hbtn' + (cls ? ' ' + cls : '') + '" data-m="' + k + '" role="button"><b>' + title + '</b><span>' + sub + '</span></div>';
const IC = {
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>'
};

Object.assign(M2S, {
  /* le menu En ligne : le garage derrière, les choix à gauche, les amis et le code à droite */
  multi: {
    open(G) { if (Online.ready()) Social.loadFriends(G); if (Online.cfg && !Lobby.watch && !Lobby.watching) Lobby.start(); },          // salons publics écoutés ici aussi : le nombre de salons ouverts se tient à jour seul
    render(G) {
      const O = Online, on = !!O.cfg, nPub = Lobby.rooms().filter((m) => m.s === 'lobby' && m.p < m.m).length, fon = Social.online();
      const nb = (n, one, many) => T(n > 1 ? many : one, { n });
      const head = m2Head(T('En ligne'));
      const room = NetRoom.on ? '<div class="m2card m2inroom"><span>' + T('Tu es dans le salon {c}', { c: '<b class="olmono">' + escH(NetRoom.code) + '</b>' }) + '</span>' + m2Btn('room', T('Y retourner'), 'on') + '</div>' : '';
      let L = '<div class="hmenu">';
      if (on) {
        L += mBtn('mquick', T('Jouer maintenant'), T('On te trouve une course qui part bientôt'), 'main');
        L += mBtn('mfriends', T('Créer un salon'), T('Tu choisis la course, tes amis te rejoignent'));
        L += mBtn('go:pubs', T('Salons publics'), nPub ? nb(nPub, '{n} salon ouvert', '{n} salons ouverts') : T('Des courses ouvertes à tous'));
      }
      L += mBtn('mduo', T('Deux sur cet écran'), T('Deux manettes, ou clavier et manette'), on ? '' : 'main') + '</div>' + (on ? '' : '<p class="qnote">' + T('Le jeu en ligne est coupé.') + '</p>');
      let R = '';
      if (on) {
        R += '<div class="m2card m2fon"><div class="m2mh"><b>' + T('AMIS EN LIGNE') + (fon.length ? ' · ' + fon.length : '') + '</b>' + (O.me ? '<span class="tlink" data-m="mallf" role="button">' + T('Tous') + '</span>' : '') + '</div>';
        if (!O.me) R += '<p>' + T('Crée ton compte pour ajouter des amis et les inviter en un clic.') + '</p><div class="qchips">' + m2Btn('go:signup', T('Créer un compte'), 'on') + '</div>';
        else if (Social.friends == null) R += '<div class="qnote">' + T('Chargement…') + '</div>';
        else if (!fon.length) R += '<div class="qnote">' + T('Aucun ami en ligne pour l\'instant.') + '</div>';
        else R += fon.slice(0, 6).map((f) => '<div class="m2fr on">' + m2Ava(f.n, true) + '<div class="m2fn"><b>' + escH(f.n) + '</b><span>' + escH(Social.where(f)) + '</span></div><div class="m2fa">' +
          (f.room && roomCodeOk(f.room) && f.room !== NetRoom.code ? m2Btn('join:' + f.room, T('Rejoindre'), 'on') : f.s !== 'race' ? m2Btn((NetRoom.on ? 'inv:' : 'invnew:') + f.id, T('Inviter')) : '') + '</div></div>').join('');
        R += '</div><div class="m2card m2code2"><label for="m2Room">' + T('REJOINDRE AVEC UN CODE') + '</label><div class="olrow"><input id="m2Room" class="m2in olmono" type="text" maxlength="8" autocomplete="off" spellcheck="false" placeholder="' + T('EX. K7PQ2M4X') + '" data-enter="mjoin">' + m2Btn('mjoin', T('Entrer'), 'on') + '</div></div>';
      }
      return head + '<div class="m2body"><div class="m2left">' + L + '</div><div class="m2side">' + m2Note() + room + R + '</div></div>';
    },
    back(G) { G.hub = null; G.hideM2(); G.showTitle(); return true; },
    act(G, k, v) {
      if (k === 'room') { G.showM2('room'); return; }
      if (k === 'mquick') { if (!NetRoom.on) Lobby.quick(); G.showM2('room'); return; }
      if (k === 'mfriends') { if (!NetRoom.on) NetRoom.create(false); G.showM2('room'); return; }
      if (k === 'mduo') { G.hideM2(); G.showQuick('duo'); return; }
      if (k === 'mallf') { G.showM2('friends', () => G.showM2('multi')); return; }
      if (k === 'mjoin') { const c = roomCodeIn(m2Val('m2Room')); if (!roomCodeOk(c)) { M2.msg = { t: T('Code de salon invalide : 8 lettres ou chiffres (les anciens codes de 6 marchent aussi).'), bad: true }; G.m2Redraw(); return; } G.joinRoom(c); return; }
      if (k === 'join') { G.joinRoom(v); return; }
      if (k === 'inv') { G.m2Run(k + ':' + v, async () => { await G.sendInvite(v); return T('Invitation envoyée.'); }); return; }
      if (k === 'invnew') { G.pendingInv = v; NetRoom.create(false); G.showM2('room'); }
    }
  },
  /* les salons publics */
  pubs: {
    open() { if (Online.cfg && !Lobby.watch && !Lobby.watching) Lobby.start(); },
    render(G) {
      const rooms = Lobby.rooms();
      let L = m2Note();
      if (!Lobby.watch && Lobby.watching) L += '<div class="qnote">' + T('Recherche des salons…') + '</div>';
      else if (!rooms.length) L += '<div class="m2card"><p>' + T('Aucun salon public pour l\'instant. La partie rapide en ouvre un, où d\'autres pourront te rejoindre.') + '</p><div class="qchips">' + m2Btn('pquick', T('Partie rapide'), 'on') + '</div></div>';
      else L += '<div class="m2pubs">' + rooms.slice(0, 24).map((m) => '<div class="m2pub">' + trackSvg(m.t) + '<div class="m2fn"><b>' + escH(T(TRACKS[m.t].name)) + '</b><span>' + escH(netCatName(m.k, m.f, m.e)) + ' · ' + T('salon de {n}', { n: escH(m.n) }) + '</span></div><em>' + m.p + '/' + m.m + '</em>' +
        (m.s === 'lobby' && m.p < m.m ? m2Btn('pjoin:' + m.c, T('Rejoindre'), 'on') : '<span class="m2st">' + (m.s === 'race' ? T('en course') : T('complet')) + '</span>') + '</div>').join('') + '</div>';
      return m2Head(T('SALONS PUBLICS'), '<div class="m2hr">' + (Lobby.watch ? '<span class="m2live"><i></i>' + T('En direct') + '</span>' : '') + m2Btn('pref', '↻ ' + T('Actualiser')) + m2Btn('pnew', T('Créer un salon public'), 'on') + '</div>') + '<div class="m2body">' + L + '</div>';
    },
    act(G, k, v) {
      if (k === 'pref') { Lobby.stop(); Lobby.start(); G.m2Redraw(); return; }
      if (k === 'pnew') { if (!NetRoom.on) NetRoom.create(true); G.showM2('room', () => G.showM2('multi')); return; }
      if (k === 'pquick') { if (!NetRoom.on) Lobby.quick(); G.showM2('room', () => G.showM2('multi')); return; }
      if (k === 'pjoin') G.joinRoom(v);
    }
  },
  /* le salon */
  room: {
    render(G) {
      const R0 = NetRoom, c = R0.cfg, host = R0.host;
      if (!R0.on || R0.st === 'joining' || !c) {
        const busy = R0.busy || (R0.on && R0.st === 'joining');
        const msg = Online.msg ? '<div class="olmsg' + (Online.msg.bad ? ' bad' : '') + '" role="status">' + escH(Online.msg.t) + '</div>' : '';
        return m2Head(T('SALON')) + '<div class="m2body"><div class="m2card m2wait">' + msg + (busy ? '<div class="m2spin" aria-hidden="true"></div><p>' + (R0.busy === 'find' ? T('Recherche d\'une course…') : R0.code ? T('Connexion au salon {c}…', { c: R0.code }) : T('Ouverture du salon…')) + '</p><div class="qchips">' + m2Btn('rleave', T('Annuler')) + '</div>'
          : '<p>' + T('Tu n\'es dans aucun salon.') + '</p><div class="qchips">' + m2Btn('rmulti', T('Retour au multijoueur'), 'on') + '</div>') + '</div></div>';
      }
      const pl = R0.list.length ? R0.list : [{ id: R0.self, n: netName(), h: 1, r: 1, ping: 0 }];
      const hostN = host ? netName() : R0.hostName || (pl.find((x) => x.h) || {}).n || '';
      const mine = netPaint(G) || { b: 0xffd23f, num: 24 };
      const msg = Online.msg ? '<div class="olmsg' + (Online.msg.bad ? ' bad' : '') + '" role="status">' + escH(Online.msg.t) + '</div>' : m2Note();
      const head = '<div class="scrhead m2rh">' + m2Back() + '<h2>' + escH(T('SALON DE {n}', { n: String(hostN).toUpperCase() })) + '</h2>' +
        '<span class="m2rc"><span>' + T('Code') + '</span><b class="olmono">' + escH(R0.code) + '</b>' + m2Btn('rlink', T('Copier le lien')) + '</span>' +
        (host ? '<div class="m2seg" role="radiogroup" aria-label="' + T('Qui peut entrer') + '"><div class="chip' + (R0.pub ? '' : ' on') + '" data-m="rpub:0" role="radio" aria-checked="' + !R0.pub + '">' + T('Avec le code') + '</div><div class="chip' + (R0.pub ? ' on' : '') + '" data-m="rpub:1" role="radio" aria-checked="' + R0.pub + '">' + T('Public') + '</div></div>'
          : '<span class="m2tag">' + (R0.pub ? T('Public') : T('Avec le code')) + '</span>') + '</div>';
      /* les places */
      let S = '<div class="m2slots">';
      const cap = Math.max(R0.cap(c), pl.length);          // les places de CETTE catégorie (le drift se court à deux)
      for (let i = 0; i < cap; i++) {
        const x = pl[i];
        if (x) {
          const me = x.id === R0.self, col = me ? mine.b : x.c, num = me ? mine.num : x.num;
          const sub = me ? T('Toi') : x.h ? T('Hôte') : netPingTxt(x.ping) || T('Pilote');
          const st = x.h ? (R0.st === 'race' ? T('En course') : T('Hôte')) : x.r ? '✓ ' + T('Prêt') : T('Pas prêt');
          S += '<div class="m2slot' + (me ? ' me' : '') + (x.r || x.h ? ' rdy' : '') + '"><i style="background:' + (col != null ? netHex(col) : 'var(--line)') + '"></i><b class="m2num">' + (num != null ? num : '—') + '</b>' +
            '<span class="m2fn"><b>' + escH(x.n) + (x.h ? ' <em>' + T('HÔTE') + '</em>' : '') + '</b><span>' + escH(sub) + '</span></span><span class="m2rdy">' + st + '</span>' +
            (me ? '' : netBlocked(x.n, x.id) ? '<span class="chip" data-m="runblock:' + encodeURIComponent(x.n) + '" role="button">' + T('Débloquer') + '</span>'
              : '<span class="chip" data-m="rblock:' + encodeURIComponent(x.n) + '" role="button" title="' + T('Masquer ses messages et ses invitations') + '">' + T('Bloquer') + '</span>') +
            (host && !x.h ? '<span class="chip m2x" data-m="rkick:' + escH(x.id) + '" role="button" title="' + T('Retirer du salon') + '" aria-label="' + T('Retirer {n} du salon', { n: escH(x.n) }) + '">✕</span>' : '') + '</div>';
        } else S += Online.ready() ? '<div class="m2slot free" data-m="rinv" role="button">' + IC.plus + '<span>' + T('Inviter un ami') + '</span></div>' : '<div class="m2slot free off"><span>' + T('Place libre') + '</span></div>';
      }
      S += '</div>';
      const mx = R0.maxAi(c), nAi = Math.min(c.ai, mx), nCars = Math.min(catMaxField(c.cat), pl.length + nAi);
      S += '<div class="m2ai">' + T('Places libres : {f} · l\'ordinateur ajoute {a} pour faire {n} au départ', { f: cap - pl.length, a: '<b>' + T(nAi > 1 ? '{n} voitures' : '{n} voiture', { n: nAi }) + '</b>', n: nCars }) + '</div>';
      /* inviter un ami : la liste */
      if (M2.ask === 'inv') {
        const F = Social.friends == null ? null : Social.friends.filter((f) => f.k === 'ok');
        S += '<div class="m2card m2invp"><div class="m2mh"><b>' + T('INVITER UN AMI') + '</b><span class="tlink" data-m="rinvx" role="button">' + T('Fermer') + '</span></div>' +
          (F == null ? '<div class="qnote">' + T('Chargement…') + '</div>' : !F.length ? '<div class="qnote">' + T('Pas encore d\'amis : ajoute-les par leur pseudo.') + '</div><div class="qchips">' + m2Btn('rfr', T('Mes amis')) + '</div>'
            : F.slice(0, 12).map((f) => '<div class="m2fr' + (f.on ? ' on' : '') + '">' + m2Ava(f.n, f.on) + '<div class="m2fn"><b>' + escH(f.n) + '</b><span>' + escH(Social.where(f)) + '</span></div><div class="m2fa">' + (pl.some((x) => x.n === f.n) ? '<span class="m2st">' + T('Déjà là') + '</span>' : m2Btn('rinvf:' + f.id, T('Inviter'), f.on ? 'on' : '')) + '</div></div>').join('')) +
          '<div class="qchips">' + m2Btn('rlink', T('Copier le lien du salon')) + '</div></div>';
      }
      /* la discussion */
      const chatOff = netStore('ovalia.chatoff.v1', 0) === 1, freeOff = netStore('ovalia.chatfree.v1', 0) === 1;
      const vis = R0.chat.map((m, i) => [m, i]).filter(([m]) => m.sys || !netBlocked(m.n, m.id)).slice(-7);
      const ch = vis.map(([m, i]) => m.sys ? '<span class="sys">' + escH(m.sys) + '</span>'
        : '<span><b>' + escH(m.n) + '</b> ' + escH(m.q ? netQuickTxt(m.q) : m.x) +
          (m.id && m.id !== R0.self ? ' <span class="chip" data-m="rreport:' + i + '" role="button" title="' + T('Signaler ce message') + '">⚑</span>' : '') + '</span>').join('');
      S += '<div class="m2chat"><div class="qchips"><span class="chip" data-m="rchathide" role="button">' + T(chatOff ? 'Afficher la discussion' : 'Masquer la discussion') + '</span>' +
        (R0.pub ? '' : '<span class="chip" data-m="rchatfree" role="button">' + T(freeOff ? 'Texte libre : coupé' : 'Texte libre : activé') + '</span>') + '</div>' +
        (chatOff ? '<div class="m2cl"><span class="sys">' + T('Discussion masquée. Tu peux toujours courir et te dire prêt.') + '</span></div>'
          : '<div class="m2cl" aria-live="polite">' + (ch || '<span class="sys">' + T('Dis bonjour !') + '</span>') + '</div><div class="m2cq">' + NET_QUICK.map(([q, t]) => '<span class="chip" data-m="rq:' + q + '" role="button">' + T(t) + '</span>').join('') +
            (R0.pub || freeOff ? '' : '<input id="m2Chat" class="m2in" type="text" maxlength="80" autocomplete="off" spellcheck="false" placeholder="' + T('Écrire…') + '" aria-label="' + T('Écrire un message') + '" data-enter="rsay">') + '</div>') + '</div>';
      /* la course */
      const C = host ? (R0.champ ? { tracks: R0.champ.tracks, r: R0.champ.r, table: champNetTable(R0.champ).map((x) => ({ n: x.n, p: x.p, me: x.k === 'h:' + R0.self })) } : null) : R0.champ;
      const k = CAT[c.cat], W = SETTINGS.find((s) => s.key === 'weather'), DM = SETTINGS.find((s) => s.key === 'dmg'), trk = C && C.r < C.tracks.length ? C.tracks[C.r] : c.track;
      let Rr = '<div class="m2card m2race"><div class="m2mh"><b>' + T('LA COURSE') + '</b><span>' + (c.rounds > 1 ? T('CHAMPIONNAT · {n} MANCHES', { n: c.rounds }) : T('UNE COURSE')) + '</span></div>' +
        '<div class="m2trk">' + trackSvg(trk, 'trk big') + '</div><div class="m2kv">' +
        '<div><span>' + T('Circuit') + '</span><b>' + escH(T(TRACKS[trk].name)) + '</b></div><div><span>' + T('Catégorie') + '</span><b>' + escH(netCatName(c.cat, c.fun, c.era)) + '</b></div>' +
        '<div><span>' + T('Durée') + '</span><b>' + escH(netDur(c)) + '</b></div><div><span>' + T('Ordinateur') + '</span><b>' + T(nAi > 1 ? '{n} voitures' : '{n} voiture', { n: nAi }) + (nAi ? ' · ' + escH(skillName(c.skill)) : '') + '</b></div>' +
        '<div><span>' + T('Météo') + '</span><b>' + (TRACKS[trk].salle && dryOnly(k.disc, trk) ? T('En salle') : c.weather === 1 && dryOnly(k.disc, trk) ? T('Sec') : T(W.opts[c.weather])) + ' · ' + T((QUICK_SKIES.find((s) => s[0] === c.sky) || QUICK_SKIES[0])[1]) + '</b></div><div><span>' + T('Conduite') + '</span><b>' + T(PHYS_MODES[c.phys].name) + '</b></div>' + (c.fun ? '' : '<div><span>' + T('Dégâts') + '</span><b>' + T(DM.opts[c.dmg]) + '</b></div>') + (c.qualy ? '<div><span>' + T('Qualifications') + '</span><b>' + T(c.qualy === 2 ? 'Normales' : 'Courtes') + '</b></div>' : '') + '</div>' +
        (host ? (R0.st === 'race' ? '' : m2Btn('redit', T('Modifier la course'))) : '') + '</div>';
      if (C && C.table && C.table.length) Rr += '<div class="m2card"><div class="m2mh"><b>' + T('CHAMPIONNAT') + '</b><span>' + T('après {a} manche(s) sur {b}', { a: C.r, b: C.tracks.length }) + '</span></div><div class="chtab">' + C.table.slice(0, 8).map((x, i) => '<div class="' + (x.me ? 'me' : '') + '"><em>' + (i + 1) + '</em><span>' + escH(x.n) + '</span><small></small><b>' + x.p + '</b></div>').join('') + '</div></div>';
      Rr += '<div class="m2liv">' + carArt(G) + '<span>' + T('Ta livrée · #{n}', { n: mine.num }) + '</span>' + m2Btn('rpaint', T('Modifier')) + '</div>';
      const rdy = pl.filter((x) => x.h || x.r).length;
      if (host) Rr += '<div class="btn m2launch' + (R0.st === 'race' ? ' dim' : '') + '" data-m="rgo" role="button"><b>' + (R0.st === 'race' ? T('COURSE EN COURS') : C && C.r > 0 && C.r < C.tracks.length ? T('MANCHE SUIVANTE') : T('LANCER')) + '</b><span>' + T(pl.length < 2 ? 'Seul pour l\'instant : l\'ordinateur complète la grille' : rdy > 1 ? '{r} pilotes sur {n} sont prêts' : '{r} pilote sur {n} est prêt', { r: rdy, n: pl.length }) + '</span></div>';
      else Rr += '<div class="btn m2launch' + (R0.st === 'race' ? ' dim' : R0.ready ? ' alt' : '') + '" data-m="rgo" role="button"><b>' + (R0.st === 'race' ? (R0.starting ? T('LA COURSE EST LANCÉE') : T('COURSE EN COURS')) : R0.ready ? T('PRÊT ✓') : T('JE SUIS PRÊT')) + '</b><span>' + (R0.st === 'race' ? (R0.starting ? T('Chargement de la piste…') : T('Tu entreras dans la suivante')) : T('L\'hôte lance la course')) + '</span></div>';
      return head + '<div class="m2body m2room">' + msg + '<div class="m2col">' + S + '</div><div class="m2col">' + Rr + '</div></div>';
    },
    back(G) { NetRoom.leave(); Online.msg = null; G.m2From = null; G.showM2('multi'); G.hub = 'multi'; return true; },
    act(G, k, v) {
      const R0 = NetRoom;
      if (k === 'rleave') { R0.leave(); G.showM2('multi'); G.hub = 'multi'; return; }
      if (k === 'rmulti') { Online.msg = null; G.showM2('multi'); G.hub = 'multi'; return; }
      if (!R0.on) return;
      if (k === 'rlink') {
        let u = R0.code; try { u = location.origin + location.pathname + '?room=' + R0.code; } catch (e) { /* */ }
        m2Copy(G, u, T('Lien du salon copié : {c}. Quiconque a ce lien peut entrer dans le salon.', { c: R0.code })); return;
      }
      if (k === 'rpub' && R0.host) { R0.pub = +v === 1; if (R0.pub && R0.cfg) { R0.cfg.yellow = 0; R0.cfg.qualy = 0; } if (R0.pub) Lobby.announce(); else Lobby.unannounce(); R0.sendRoom(); return; }
      if (k === 'rkick' && R0.host) {
        const x = R0.list.find((p) => String(p.id) === String(v)), who = x ? x.n : T('Pilote');
        if (G._kickAsk !== v || performance.now() - (G._kickAskT || 0) > 5000) { G._kickAsk = v; G._kickAskT = performance.now(); Online.msg = { t: T('Retirer {n} du salon ? Touche encore ✕ pour confirmer.', { n: who }), bad: true }; G.m2Redraw(); return; }
        G._kickAsk = null; R0.kick(v); return;
      }
      if (k === 'rinv') { M2.ask = 'inv'; Social.loadFriends(G); G.m2Redraw(); return; }
      if (k === 'rinvx') { M2.ask = ''; G.m2Redraw(); return; }
      if (k === 'rfr') { G.showM2('friends', () => G.showM2('room')); return; }
      if (k === 'rinvf') { G.m2Run('rinvf:' + v, async () => { await G.sendInvite(v); return T('Invitation envoyée.'); }); return; }
      if (k === 'rblock') { const n = decodeURIComponent(v); if (netBlock(n)) G.toast(T('{n} est bloqué : ses messages et invitations sont masqués sur cet appareil.', { n }), 3000); G.m2Redraw(); return; }
      if (k === 'runblock') { netUnblock(decodeURIComponent(v)); G.m2Redraw(); return; }
      if (k === 'rreport') { const m = R0.chat[+v]; if (!m || m.sys) return; netReport(m.n, m.q ? netQuickTxt(m.q) : m.x, R0.code).then((sent) => G.toast(sent ? T('Message signalé. Tu peux aussi bloquer ce joueur.') : T('Signalement gardé sur cet appareil (envoi au serveur pas encore activé). Tu peux aussi bloquer ce joueur.'), 3600)); return; }
      if (k === 'rchathide') { netStoreSet('ovalia.chatoff.v1', netStore('ovalia.chatoff.v1', 0) === 1 ? 0 : 1); G.m2Redraw(); return; }
      if (k === 'rchatfree') { netStoreSet('ovalia.chatfree.v1', netStore('ovalia.chatfree.v1', 0) === 1 ? 0 : 1); G.m2Redraw(); return; }
      if (k === 'rq') { R0.say2(v); return; }
      if (k === 'rsay') { const e = $('m2Chat'); if (!e) return; const t = e.value; e.value = ''; R0.say2(null, t); return; }
      if (k === 'rpaint') { G.hideM2(); G.openPanel('paint', () => G.showM2('room')); return; }
      if (k === 'redit' && R0.host && R0.st !== 'race') { G.showM2('edit', () => G.showM2('room')); return; }
      if (k === 'rgo') {
        if (R0.host) { if (R0.st !== 'race') NetRace.hostStart(G); return; }
        if (R0.locked()) return;
        R0.ready = !R0.ready; if (R0.hostPeer) R0.hostPeer.send({ t: 'rdy', r: R0.ready ? 1 : 0 }); G.m2Redraw();
      }
    }
  },
  /* « Modifier la course » : un brouillon, appliqué d'un coup en validant */
  edit: {
    open() { M2.data.cfg = Object.assign({}, NetRoom.cfg || NetRoom.defCfg()); },
    render(G) {
      const R0 = NetRoom, c = M2.data.cfg; if (!R0.on || !R0.host || !c) return m2Head(T('MODIFIER LA COURSE')) + '<div class="m2body"><p class="qnote">' + T('Seul l\'hôte peut changer ces choix.') + '</p></div>';
      const ch = (k, list, cur) => G.qChips(k, list, cur).replace(/data-q="/g, 'data-m="e' + '');
      const W = SETTINGS.find((s) => s.key === 'weather'), DM = SETTINGS.find((s) => s.key === 'dmg'), hum = R0.humans(), mx = Math.max(0, catMaxField(c.cat) - hum);
      const row = (lbl, body) => '<div class="srow"><div class="sl"><b>' + lbl + '</b></div>' + body + '</div>';
      let L = row(T('Format'), ch('rounds', NET_ROUNDS.map(([v, n]) => [v, T(n)]), c.rounds)) +
        (!netLaps(c) ? '' : row(T('Durée de chaque manche'), ch('laps', SETTINGS.find((s) => s.key === 'laps').opts.map((o, i) => [i, T(o)]).slice(0, 6), c.laps))) +
        row(T('Voitures de l\'ordinateur'), ch('ai', NET_AI.filter((n) => n <= mx).concat(mx > 0 && !NET_AI.includes(mx) ? [mx] : []).map((n) => [n, String(n)]), Math.min(c.ai, mx))) +
        row(T('Niveau des adversaires'), ch('skill', SKILL_PRESETS.map(([v, n]) => [v, T(n)]), SKILL_PRESETS.reduce((a, p) => (Math.abs(p[0] - c.skill) < Math.abs(a - c.skill) ? p[0] : a), SKILL_PRESETS[0][0]))) +
        row(T('Météo'), ch('wx', W.opts.map((o, i) => [i, T(o)]), c.weather)) +
        row(T('Heure'), ch('sky', QUICK_SKIES.map(([v, n]) => [v, T(n)]), c.sky)) +
        (c.fun ? '' : row(T('Dégâts'), ch('dmg', DM.opts.map((o, i) => [i, T(o)]), c.dmg)) +
        row(T('Mode de conduite'), ch('phys', PHYS_MODES.map((m, i) => [i, T(m.name)]), c.phys)) +
        row(T('Grille de départ'), ch('grid', [[0, T('Tirage')], [1, T('Classement du salon')]], c.grid || 0)) +
        row(T('Départ'), ch('start', [[0, T('Arrêté')], [1, T('Lancé sur ovale')]], c.start || 0)) +
        (R0.pub ? '' : row(T('Neutralisations et manches'), ch('yel', [[0, T('Non')], [1, T('Oui, arbitrées par l\'hôte')]], c.yellow || 0))) +
        (R0.pub || c.fun || !Sport.of(CAT[c.cat].disc).quali ? '' : row(T('Qualifications synchronisées'), ch('qualy', [[0, T('Non')], [1, T('Courtes')], [2, T('Normales')]], c.qualy || 0))) +
        (DISC[CAT[c.cat].disc].energy ? row(T('Mode attaque'), ch('featk', SETTINGS.find((s) => s.key === 'feAtk').opts.map((o, i) => [i, T(o)]), c.feAtk || 0)) : ''));
      const Rr = G.qSection(T('Mode'), G.qChips('fun', [[0, T('Course')], [1, T('Kart fun')]], c.fun ? 1 : 0).replace(/data-q="/g, 'data-m="e') + (c.fun ? '<div class="qnote">' + T('Freine en tournant pour déraper, relâche le frein : turbo ! Suis la terre pour couper les virages.') + '</div>' : '')) + (c.fun ? '' : G.qSection(T('Catégorie'), '<div class="qcats">' + G.qCats({ cat: c.cat }).replace(/data-q="cat:/g, 'data-m="ecat:') + '</div>')) +
        (c.fun || !Epoques.has(c.cat) ? '' : G.qSection(T(Epoques.kinds(c.cat) ? 'Kart' : 'Époque'), Epoques.cards(c.cat, c.era, 'eera').replace(/data-q="/g, 'data-m="') + Epoques.card(c.cat, c.era))) +
        G.qSection(T('Circuit') + (c.rounds > 1 ? ' <small>' + T('puis les suivants') + '</small>' : ''), '<div class="qtracks">' + netAllTracks(c.cat).map((id) => '<div class="qtrk' + (c.track === id ? ' on' : '') + '" data-m="etrk:' + id + '" role="button">' + trackSvg(id) + '<span>' + escH(T(TRACKS[id].name)) + (TRACKS[id].user ? ' (' + T('créé') + ')' : '') + '</span></div>').join('') + '</div>');
      return m2Head(T('MODIFIER LA COURSE'), '<div class="m2hr">' + m2Btn('back', T('Annuler')) + '<div class="btn m2ok2" data-m="eok" role="button">' + T('VALIDER') + '</div></div>') + '<div class="m2body m2two m2edit"><div class="m2col">' + Rr + '</div><div class="m2col">' + L +
        '<p class="m2small">' + T('Les pilotes du salon voient les changements en validant. Ceux qui étaient prêts devront confirmer à nouveau.') + '</p></div></div>';
    },
    act(G, k, v) {
      const R0 = NetRoom, c = M2.data.cfg; if (!R0.on || !R0.host || !c) return;
      if (k === 'ecat') { if (!CAT[v] || !catFree(CAT[v])) return; if (catMaxField(v) < R0.humans()) { G.toast(T('Trop de pilotes pour cette catégorie'), 1800); return; } c.cat = v; c.era = Epoques.has(v) ? Epoques.clean(v, c.era) : ''; if (!netAllTracks(v).includes(c.track)) c.track = netTracks(v)[0]; }
      else if (k === 'efun') { if (+v && catMaxField('kart') < R0.humans()) { G.toast(T('Trop de pilotes pour cette catégorie'), 1800); return; } c.fun = +v ? 1 : 0; if (c.fun) { c.cat = 'kart'; if (!netTracks('kart').includes(c.track)) c.track = netTracks('kart')[0]; } }
      else if (k === 'eera') c.era = Epoques.clean(c.cat, v);
      else if (k === 'etrk') { if (netAllTracks(c.cat).includes(v)) c.track = v; }
      else if (k === 'erounds') c.rounds = +v | 0;
      else if (k === 'elaps') c.laps = +v | 0;
      else if (k === 'eai') c.ai = +v | 0;
      else if (k === 'eskill') c.skill = +v | 0;
      else if (k === 'ewx') c.weather = +v | 0;
      else if (k === 'esky') c.sky = v;
      else if (k === 'edmg') c.dmg = +v | 0;
      else if (k === 'ephys') c.phys = +v | 0;
      else if (k === 'egrid') c.grid = clamp(+v | 0, 0, 1);
      else if (k === 'estart') c.start = clamp(+v | 0, 0, 1);
      else if (k === 'eyel') c.yellow = R0.pub ? 0 : clamp(+v | 0, 0, 1);
      else if (k === 'equaly') c.qualy = R0.pub ? 0 : clamp(+v | 0, 0, 2);
      else if (k === 'efeatk') c.feAtk = clamp(+v | 0, 0, 3);
      else if (k === 'eok') {
        const old = R0.cfg, nw = R0.cfgSan(c); nw.ai = Math.min(nw.ai, Math.max(0, catMaxField(nw.cat) - R0.humans()));
        const changed = JSON.stringify(old) !== JSON.stringify(nw);
        if (changed) {
          if (!old || old.cat !== nw.cat || old.fun !== nw.fun || old.era !== nw.era || old.track !== nw.track || old.rounds !== nw.rounds) R0.champ = null;
          R0.cfg = nw; for (const P of R0.peers.values()) P.ready = false; R0.sendRoom();
        }
        G.m2Leave(); return;
      }
      else return;
      G.m2Redraw();
    }
  }
});

/* ---------- branchements ---------- */
{
  const G = Game;
  const top = $('tTop');
  if (top) top.addEventListener('pointerdown', (e) => {
    const t = e.target.closest ? e.target.closest('[role=button]') : null; if (!t) return;
    e.preventDefault(); e.stopPropagation();
    if (t.id === 'hbMe') G.showM2('account');
    else if (t.id === 'hbFriends') { M2.data.tab = 'list'; G.showM2('friends'); }
    else if (t.id === 'hbMail') G.showM2('friends');
  });
  /* écrans d'onglets : ceux du jeu seul, sans l'écran partagé ni l'ancien onglet « En ligne » ; « À deux » seul.
     Le bouton choisi au clavier ou à la manette le reste quand l'écran est redessiné (les flèches ‹ › se tapent plusieurs fois) */
  const rq = G.renderQuick;
  G.renderQuick = function () {
    const keep = QUICK_TABS.slice(), tab = this.qTab, box = $('quick'), f = Nav.cur && box.contains(Nav.cur) && Nav.cur.dataset.q, seen = box.dataset.view;
    const L = tab === 'duo' ? keep.filter((t) => t[0] === 'duo') : keep.filter((t) => t[0] !== 'duo' && t[0] !== 'online' && t[0] !== (tab === 'week' ? 'daily' : 'week') && t[0] !== (tab === 'duel' ? 'elim' : 'duel') && t[0] !== (tab === 'hall' ? 'fun' : 'hall'));          // un seul onglet « Défis », un seul « Survie et duels », un seul « Kart fun » (avec la soirée en salle)
    QUICK_TABS.length = 0; QUICK_TABS.push(...L);
    try { rq.apply(this, arguments); } finally { QUICK_TABS.length = 0; QUICK_TABS.push(...keep); }
    box.classList.toggle('qone', tab === 'duo'); box.classList.toggle('stage', this.qStage()); box.dataset.view = this.qView;
    if (f && Nav.dev !== 'mouse' && Nav.dev !== 'touch' && !Nav.cur.isConnected) {
const see = (q) => [...box.querySelectorAll(q)].find((x) => x.offsetParent);          // la liste refermée reste dans la page, cachée
      const e = (this.qView && seen !== this.qView && see('.qmain .on[data-q]')) || see('[data-q="' + CSS.escape(f) + '"]') || (seen && see('[data-q="view:' + seen + '"]'));
      if (e) Nav.focus(e);
    }
  };
  /* l'ancien onglet « En ligne » : le salon ou le menu Multijoueur */
  const sq = G.showQuick;
  G.showQuick = function (tab) {
    if (tab === 'online') { this.hub = 'multi'; this.showM2(NetRoom.on ? 'room' : 'multi'); return; }
    return sq.apply(this, arguments);
  };
  /* course en ligne : les écrans du calque se ferment au départ */
  const nb = NetRace.begin;
  NetRace.begin = function (Gm) {
    /* un menu resté ouvert (peinture, réglages, accueil…) cachait la course, partie sans lui */
    Gm.barBack = null; if (Gm.panelOpen) { Gm.panelThen = null; Gm.closePanel(); }
    if (Gm.settingsOpen) Gm.closeSettings(); if (Gm.howOpen) Gm.closeHow(); if (Gm.titleOpen) Gm.hideTitle(); if (Gm.newcOpen) Gm.hideNewc(); if (Gm.seasonOpen) Gm.hideSeason(true); Gm.hideCareers();
    $('results').classList.remove('on'); if (Gm.m2Open) { Gm._m2Busy = true; try { Gm.hideM2(); } finally { Gm._m2Busy = false; } } return nb.apply(this, arguments); };
  /* résultats d'une course en ligne : retour au salon, revanche */
  const rb = G.resultsBack;
  G.resultsBack = function () {
    if (!this.netRun) return rb.apply(this, arguments);
    /* l'hôte fait rouler la course : s'il part, elle s'arrête pour tout le monde. On le prévient, un second appui confirme */
    if (NetRoom.host && NetRace.live && !NetRace.ended && NetRace.running(this).some((c) => c !== this.player) && !(netNow() - (this._netAsk || -99) < 8)) {
      this._netAsk = netNow(); this.toast(T('Les autres roulent encore : si tu pars, leur course s\'arrête. Appuie encore pour partir.'), 4200); return;
    }
    this._netAsk = null; $('results').classList.remove('on'); NetRace.stop(this); this.race.state = 'menu';
    this.hub = 'multi'; this.showM2(NetRoom.on ? 'room' : 'multi');
  };
  G.onAgain = (function (oa) {
    return function () {
      if (!this.netRun) return oa.apply(this, arguments);
      const R0 = NetRoom, all = NetRace.ended || !R0.on;
      this.resultsBack();
      if (!R0.on || this.netRun && NetRace.live) return;
      if (R0.host) { if (all) setTimeout(() => { if (R0.on && R0.host && R0.st !== 'race') NetRace.hostStart(this); }, 300); else this.toast(T('Course arrêtée pour tout le monde : relance quand ils sont prêts'), 2600); }
      else { R0.ready = true; if (R0.hostPeer) R0.hostPeer.send({ t: 'rdy', r: 1 }); R0.say2('rem'); }
    };
  })(G.onAgain);
  const dr = G.drawResults;
  G.drawResults = function () {
    const r = dr.apply(this, arguments);
    if (!this.netRun) return r;
    try {
      const R0 = NetRoom, at = $('againTxt'), bg = $('btnGarage');
      if (at) at.textContent = !R0.on ? T('RETOUR') : R0.host ? T('REVANCHE') : T('REVANCHE ?');
      if (bg) bg.textContent = R0.on ? T('RETOUR AU SALON') : T('EN LIGNE');
    } catch (e) { /* affichage seulement */ }
    return r;
  };
  /* lien ?room=CODE : le salon s'ouvre une fois le jeu prêt */
  const st = G.showTitle;
  G.showTitle = function () {
    const r = st.apply(this, arguments);
    if (this._roomLink && !this._welcome) { const c = this._roomLink; this._roomLink = ''; setTimeout(() => { this.hub = 'multi'; this.joinRoom(c); }, 300); }
    return r;
  };
  /* langue changée : les écrans du calque aussi */
  const rl = G.relang; G.relang = function () { const r = rl.apply(this, arguments); this.m2Redraw(); this.homeBar(); return r; };
}

Object.assign(I18N.en, {
  'GG': 'GG', 'Prêt !': 'Ready!', 'Attendez-moi': 'Wait for me', 'Bonne course': 'Good race', 'Revanche ?': 'Rematch?', 'Salut !': 'Hi!',
  'connexion excellente': 'excellent connection', 'connexion bonne': 'good connection', 'connexion moyenne': 'average connection', 'connexion faible': 'weak connection',
  '{n} a rejoint le salon': '{n} joined the room', '{n} a quitté le salon': '{n} left the room',
  'À débloquer : {l}': 'To unlock: {l}', 'Couleurs': 'Colours', 'Autocollants': 'Stickers', 'Pièces': 'Parts', 'Mes livrées': 'My liveries', 'Collection': 'Collection', 'Pilote': 'Driver', 'Numéro': 'Number',
  'Jouer maintenant': 'Play now', 'On te trouve une course qui part bientôt': 'We find you a race that starts soon', 'Créer un salon': 'Create a room', 'Tu choisis la course, tes amis te rejoignent': 'You pick the race, your friends join', 'Salons publics': 'Public rooms', 'Des courses ouvertes à tous': 'Races open to everyone', 'Deux sur cet écran': 'Two on this screen', 'Deux manettes, ou clavier et manette': 'Two gamepads, or keyboard and gamepad',
  'Tu es dans le salon {c}': 'You are in room {c}', 'Y retourner': 'Go back',
  'PARTIE RAPIDE': 'QUICK MATCH', 'Un seul bouton : on te trouve une course qui part bientôt': 'One button: we find you a race starting soon',
  'JOUER AVEC DES AMIS': 'PLAY WITH FRIENDS', 'Crée ton salon et invite-les, ou rejoins le leur': 'Create your room and invite them, or join theirs',
  'SALONS PUBLICS': 'PUBLIC ROOMS', 'Choisis une course ouverte à tous dans la liste': 'Pick a race open to all from the list', '{n} salons ouverts': '{n} open rooms', '{n} salon ouvert': '{n} open room',
  'À DEUX SUR CET ÉCRAN': 'TWO ON THIS SCREEN', 'Écran partagé, deux manettes ou clavier + manette': 'Split screen, two pads or keyboard + pad',
  'AMIS EN LIGNE': 'FRIENDS ONLINE', 'Tous': 'All', 'Crée ton compte pour ajouter des amis et les inviter en un clic.': 'Create your account to add friends and invite them in one click.',
  'Aucun ami en ligne pour l\'instant.': 'No friend online right now.', 'REJOINDRE AVEC UN CODE': 'JOIN WITH A CODE', 'EX. K7PQ2M4X': 'E.G. K7PQ2M4X', 'Entrer': 'Enter',
  'salon de {n}': '{n}\'s room', 'complet': 'full', 'Actualiser': 'Refresh', 'En direct': 'Live',
  'SALON': 'ROOM', 'Connexion au salon {c}…': 'Connecting to room {c}…', 'Ouverture du salon…': 'Opening the room…', 'Tu n\'es dans aucun salon.': 'You are not in a room.', 'Retour au multijoueur': 'Back to multiplayer',
  'SALON DE {n}': '{n}\'S ROOM', 'Code': 'Code', 'Copier le lien': 'Copy link', 'Qui peut entrer': 'Who can join', 'Avec le code': 'With the code', 'Public': 'Public',
  'Toi': 'You', 'Hôte': 'Host', 'HÔTE': 'HOST', 'Prêt': 'Ready', 'Pas prêt': 'Not ready', 'Retirer {n} du salon': 'Remove {n} from the room', 'Inviter un ami': 'Invite a friend', 'Place libre': 'Free spot',
  'Places libres : {f} · l\'ordinateur ajoute {a} pour faire {n} au départ': 'Free spots: {f} · the computer adds {a} to make {n} at the start', '{n} voitures': '{n} cars', '{n} voiture': '{n} car',
  'INVITER UN AMI': 'INVITE A FRIEND', 'Fermer': 'Close', 'Déjà là': 'Already here', 'Copier le lien du salon': 'Copy the room link', 'Dis bonjour !': 'Say hello!', 'Écrire…': 'Write…', 'Écrire un message': 'Write a message',
  'LA COURSE': 'THE RACE', 'CHAMPIONNAT · {n} MANCHES': 'CHAMPIONSHIP · {n} ROUNDS', 'UNE COURSE': 'ONE RACE', 'Ordinateur': 'Computer', 'Conduite': 'Driving',
  'Modifier la course': 'Edit the race', 'CHAMPIONNAT': 'CHAMPIONSHIP', 'après {a} manche(s) sur {b}': 'after {a} of {b} round(s)', 'LANCER': 'START',
  '{r} pilotes sur {n} sont prêts': '{r} of {n} drivers are ready', '{r} pilote sur {n} est prêt': '{r} of {n} drivers is ready', 'Seul pour l\'instant : l\'ordinateur complète la grille': 'Alone for now: the computer fills the grid',
  'Tu entreras dans la suivante': 'You will join the next one', 'LA COURSE EST LANCÉE': 'THE RACE IS STARTING', 'Chargement de la piste…': 'Loading the track…', 'La course est partie depuis {s} s : à toi !': 'The race started {s} s ago: go!', 'L\'hôte lance la course': 'The host starts the race', 'Lien du salon copié : {c}. Quiconque a ce lien peut entrer dans le salon.': 'Room link copied: {c}. Anyone with this link can join the room.',
  'MODIFIER LA COURSE': 'EDIT THE RACE', 'Seul l\'hôte peut changer ces choix.': 'Only the host can change these.', 'Seul l\'hôte peut changer ces choix': 'Only the host can change these',
  'Durée de chaque manche': 'Length of each round', 'Qualifications': 'Qualifying', 'Voitures de l\'ordinateur': 'Computer cars', 'Niveau de l\'ordinateur': 'Computer level', 'puis les suivants': 'then the next ones',
  'Les pilotes du salon voient les changements en validant. Ceux qui étaient prêts devront confirmer à nouveau.': 'Room drivers see the changes once you confirm. Those who were ready will have to confirm again.',
  'VALIDER': 'CONFIRM', 'Recherche d\'une course…': 'Looking for a race…', 'ANNULER': 'CANCEL', 'Options': 'Options', 'Suivant': 'Next',
  'Course arrêtée pour tout le monde : relance quand ils sont prêts': 'Race stopped for everyone: restart when they are ready', 'Les autres roulent encore : si tu pars, leur course s\'arrête. Appuie encore pour partir.': 'The others are still racing: if you leave, their race stops. Press again to leave.',
  'RETOUR': 'BACK', 'REVANCHE': 'REMATCH', 'REVANCHE ?': 'REMATCH?', 'RETOUR AU SALON': 'BACK TO THE ROOM',
  'Bloquer': 'Block', 'Débloquer': 'Unblock', 'Masquer ses messages et ses invitations': 'Hide their messages and invitations',
  'Signaler ce message': 'Report this message', 'Masquer la discussion': 'Hide chat', 'Afficher la discussion': 'Show chat',
  'Texte libre : coupé': 'Free text: off', 'Texte libre : activé': 'Free text: on',
  'Discussion masquée. Tu peux toujours courir et te dire prêt.': 'Chat hidden. You can still race and mark yourself ready.',
  '{n} est bloqué : ses messages et invitations sont masqués sur cet appareil.': '{n} is blocked: their messages and invitations are hidden on this device.',
  'Message signalé. Tu peux aussi bloquer ce joueur.': 'Message reported. You can also block this player.',
  'Signalement gardé sur cet appareil (envoi au serveur pas encore activé). Tu peux aussi bloquer ce joueur.': 'Report kept on this device (server reporting not enabled yet). You can also block this player.',
  'QG': 'HQ', 'Week-end': 'Weekend', 'Classement': 'Standings', 'Préparer': 'Prepare', 'Essais': 'Practice', '{n} amélioration à ta portée': '{n} upgrade within reach', '{n} améliorations à ta portée': '{n} upgrades within reach', 'Réglages et développement': 'Setup and development', 'La saison commence': 'The season starts', '{n} non lu': '{n} unread', 'Rien de nouveau': 'Nothing new', 'Forme, objectifs, trophées': 'Form, goals, trophies', 'Les journalistes t\'attendent': 'The journalists are waiting', 'Objectif : {g}': 'Goal: {g}',
  'MES CARRIÈRES': 'MY CAREERS', 'Menu principal': 'Main menu', 'En ligne': 'Online', 'Éditeur': 'Editor', 'Carrière': 'Career', 'Course rapide': 'Quick race', 'Garage': 'Garage', 'Réglages': 'Settings', 'Saison {s}': 'Season {s}',
  'Faciles': 'Easy', 'Normaux': 'Normal', 'Forts': 'Strong', 'Adversaires': 'Opponents', 'Plus d\'options': 'More options', 'Classement et fantôme': 'Leaderboard and ghost', '{n} voitures · environ {m} min': '{n} cars · about {m} min', 'écran partagé à {n}': 'split screen for {n}',
  'Catégorie précédente': 'Previous category', 'Catégorie suivante': 'Next category', 'Circuit précédent': 'Previous track', 'Circuit suivant': 'Next track', 'Toutes les catégories': 'All categories', 'Tous les circuits': 'All tracks',
  'JOUER SEUL': 'SOLO', 'Carrière, course rapide, contre-la-montre, défis': 'Career, quick race, time trial, challenges', 'En ligne avec tes amis ou à deux sur cet écran': 'Online with your friends or two on this screen',
  'Tes voitures, couleurs, numéros et réglages': 'Your cars, colours, numbers and setup', 'Commandes, aides, graphismes, son, langue': 'Controls, assists, graphics, sound, language',
  'Ton propre championnat, tes circuits, tes règles': 'Your own championship, your tracks, your rules', 'Anciens chapitres': 'Past chapters', 'rejoue les saisons déjà terminées et tente les 3 étoiles': 'replay finished seasons and go for 3 stars', 'Voir': 'See', '· rejoue les saisons déjà terminées et tente les 3 étoiles': '· replay finished seasons and go for 3 stars', 'Voir ›': 'See ›'
});

'use strict';
/* =====================================================================================================================
   DÉFIER UN AMI : un lien « bats mon temps » (docs/DEFI.md).

   Le lien contient tout : catégorie, circuit, temps, nom et tour enregistré. Ni compte ni serveur : il est derrière un « # »,
   que le navigateur n'envoie jamais au site. L'ami l'ouvre, voit le temps à battre et court contre la voiture fantôme.
   Le tour est allégé pour que le lien tienne dans un message : un point sur quatre (un sur deux pour la hauteur), au décimètre, écarts seconds en code de
   Rice ; à la réception, une courbe repasse par les points et redonne un fantôme ordinaire (Ghost, 15i-quick.js).
   ===================================================================================================================== */
const defiCs = (t) => Math.round(t * 100);
/* temps au centième (fmtTime s'arrête au dixième : deux temps différents y paraissent égaux) */
const defiTime = (t) => { const c = defiCs(t), s = (c % 6000) / 100; return Math.floor(c / 6000) + ':' + (s < 10 ? '0' : '') + s.toFixed(2); };
const defiGap = (a, b) => (Math.abs(defiCs(a) - defiCs(b)) / 100).toFixed(2);

const Defi = (() => {
  const C = GhostShare.codec, VER = 1, STEP = [4, 2, 4, 4, 4, 4], Q = [2, 2, 2, 10, 5, 10], ESC = 15, KEY = 'ovalia.defi.v1';
  const zz = (v) => (v < 0 ? -2 * v - 1 : 2 * v), unzz = (u) => (u % 2 ? -(u + 1) / 2 : u / 2), own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  /* un défi ne vaut que sur un circuit du jeu, dans une catégorie qui y court : un circuit dessiné n'existe pas chez l'ami */
  const can = (cat, track) => own(CAT, cat) && own(TRACKS, track) && !TRACKS[track].user && catFree(CAT[cat]) && trackOk(DISC[CAT[cat].disc], track);

  /* ---------- écriture bit à bit ---------- */
  function writer(a) {
    let cur = 0, n = 0; const bit = (b) => { cur = (cur << 1) | b; if (++n === 8) { a.push(cur); cur = n = 0; } };
    const bits = (v, k) => { for (let i = k - 1; i >= 0; i--) bit(Math.floor(v / 2 ** i) % 2); };
    return { bits, rice(u, k) { const q = Math.floor(u / 2 ** k); if (q >= ESC) { for (let i = 0; i < ESC; i++) bit(1); bits(u, 26); return; } for (let i = 0; i < q; i++) bit(1); bit(0); bits(u, k); }, end() { while (n) bit(0); } };
  }
  function reader(a, i, end) {
    let n = 0; const bit = () => { if (i >= end) throw new Error('fin'); const b = (a[i] >> (7 - n)) & 1; if (++n === 8) { n = 0; i++; } return b; };
    const bits = (k) => { let v = 0; while (k-- > 0) v = v * 2 + bit(); return v; };
    return { bits, rice(k) { let q = 0; while (q < ESC && bit()) q++; return q === ESC ? bits(26) : q * 2 ** k + bits(k); }, pos: () => (n ? i + 1 : i) };
  }
  const riceLen = (u, k) => { const q = Math.floor(u / 2 ** k); return q >= ESC ? ESC + 26 : q + 1 + k; };

  /* ---------- lien ---------- */
  function encode(r) {
    const a = [VER], g = r.g, n = Math.floor(g.length / 6);
    C.putS(a, r.cat); C.putS(a, r.track); C.putV(a, defiCs(r.t)); C.putS(a, Array.from(String(r.name || '')).slice(0, 20).join('')); C.putV(a, n);
    const w = writer(a);
    for (let k = 0; k < 6; k++) {
      const st = STEP[k], m = Math.ceil((n - 1) / st) + 1, v = []; for (let i = 0; i < n; i++) v.push(g[i * 6 + k]);
      if (k === 4) for (let i = 1; i < n; i++) v[i] -= Math.round((v[i] - v[i - 1]) / 6283.185) * 6283.185;          // cap sans saut d'un tour complet
      const q = []; for (let j = 0; j < m; j++) { const i = j * st; q.push(Math.round((i < n ? v[i] : v[n - 1] + (v[n - 1] - v[n - 2]) * (i - n + 1)) / Q[k])); }
      const e = q.map((x, j) => zz(j < 2 ? x - (j ? q[0] : 0) : x - 2 * q[j - 1] + q[j - 2])), rest = e.slice(2);
      let kb = 0, best = Infinity; for (let b = 0; b < 12; b++) { const L = rest.reduce((s, u) => s + riceLen(u, b), 0); if (L < best) { best = L; kb = b; } }
      w.bits(kb, 4); w.bits(e[0], 24); w.bits(e[1], 24); for (const u of rest) w.rice(u, kb);
    }
    w.end(); const h = C.sum(a, a.length); a.push(h >> 8, h & 255);
    return C.b64(a) + 'Z';          // une lettre à la fin : les messageries laissent parfois un « - » ou un « _ » final hors du lien
  }
  function decode(code) {
    if (typeof code !== 'string' || code.length < 40 || code.length > 20000) return null;
    const a = C.unb64(code.slice(0, -1)); if (!a || a[0] !== VER) return null;
    const end = a.length - 2, h = C.sum(a, end); if ((h >> 8) !== a[end] || (h & 255) !== a[end + 1]) return null;
    let i = 1;
    const getV = () => { let v = 0, m = 1, b; do { if (i >= end || m > 2 ** 28) throw new Error('v'); b = a[i++]; v += (b % 128) * m; m *= 128; } while (b >= 128); return v; };
    const getS = () => { const n = getV(); if (n > 96 || i + n > end) throw new Error('s'); const t = new TextDecoder().decode(new Uint8Array(a.slice(i, i + n))); i += n; return t; };
    try {
      const cat = getS(), track = getS(), t = getV() / 100, name = ghName(getS()).slice(0, 20), n = getV();          // nom du défi filtré comme le chat (D50)
      if (!can(cat, track) || !(t >= 5 && t <= 900) || n < 10 || n > 1000) return null;
      const r = reader(a, i, end), g = new Array(n * 6);
      for (let k = 0; k < 6; k++) {
        const st = STEP[k], m = Math.ceil((n - 1) / st) + 1, kb = r.bits(4), q = [unzz(r.bits(24))]; q.push(q[0] + unzz(r.bits(24)));
        for (let j = 2; j < m; j++) { const v = 2 * q[j - 1] - q[j - 2] + unzz(r.rice(kb)); if (Math.abs(v) > 1e6) return null; q.push(v); }
        const at = (j) => (j < 0 ? 2 * q[0] - q[1] : j >= m ? 2 * q[m - 1] - q[m - 2] : q[j]);
        for (let s = 0; s < n; s++) {          // courbe de Catmull-Rom entre les points gardés
          const j = Math.floor(s / st), f = (s % st) / st, p0 = at(j - 1), p1 = at(j), p2 = at(j + 1), p3 = at(j + 2);
          let v = Q[k] * (p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0))));
          if (k === 4) v -= Math.round(v / 6283.185) * 6283.185;
          g[s * 6 + k] = Math.round(v);
        }
      }
      return r.pos() === end ? { cat, track, t, name, g } : null;
    } catch (e) { return null; }
  }
  /* le code d'un défi, dans un lien ou dans tout le message collé */
  const find = (txt) => { const m = /[#?&]defi=([\w-]*)/.exec(String(txt || '')); return m ? m[1] : null; };
  const online = () => /^https?:$/.test(location.protocol);
  const link = (r) => location.origin + location.pathname + '#defi=' + encode(r);

  /* ---------- mon nom sur le défi ---------- */
  function myName() { let s = ''; try { s = localStorage.getItem(KEY) || ''; } catch (e) { s = ''; } return ghName(s).slice(0, 20) || (Online.me && Online.me.name) || (Online.guest && Online.guest.name) || ''; }
  function setName(n) { try { localStorage.setItem(KEY, n); } catch (e) { /* stockage bloqué : le nom vaut pour ce lien */ } }

  /* ---------- lien reçu ---------- */
  const O = { incoming: null, out: null, can, encode, decode, find, link, online, myName, setName };
  O.read = () => {
    const c = find(location.hash); if (c == null) return false;
    O.incoming = decode(c) || { bad: true };
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* l'adresse garde le défi : il se rouvrira */ }
    return true;
  };
  return O;
})();

Object.assign(I18N.en, { 'DÉFI': 'CHALLENGE', 'Renvoyer le défi': 'Send the challenge back', '{n} battu de {d} s !': '{n} beaten by {d} s!' });

/* ---------- les deux écrans (calque #m2, 15zzw-comptes.js) ---------- */
const defiWhat = (r) => escH(T(CAT[r.cat].name)) + ' · ' + escH(T(TRACKS[r.track].name));
/* défi reçu */
M2S.defi = {
  render() {
    const r = Defi.incoming; if (!r) return '';
    if (r.bad) return m2Head(T('DÉFI')) + '<div class="m2body dfb"><div class="m2card dfc"><b>' + T(HT('Ce lien de défi est incomplet', 'This challenge link is incomplete')) + '</b><p>' + T(HT('Il a sûrement été coupé en route. Demande à ton ami de te le renvoyer en entier.', 'It was probably cut on the way. Ask your friend to send the whole link again.')) + '</p>' +
      '<div class="btn m2go" data-defi="later" role="button">' + T(HT('ALLER À L\'ACCUEIL', 'GO TO HOME')) + '</div></div></div>';
    const mine = Save.quick.tt[r.cat + ':' + r.track], won = mine && defiCs(mine.t) < defiCs(r.t), n = escH(r.name || T(HT('Un ami', 'A friend')));
    return m2Head(T('DÉFI')) + '<div class="m2body dfb"><div class="m2card dfc">' + trackSvg(r.track, 'trk big') + '<b>' + T(HT('{n} te défie !', '{n} challenges you!'), { n }) + '</b><p>' + defiWhat(r) + '</p>' +
      '<div class="dft"><small>' + T(HT('Temps à battre', 'Time to beat')) + '</small><strong>' + defiTime(r.t) + '</strong></div>' +
      (mine ? '<p>' + (won ? T(HT('Tu as déjà fait mieux : {t}. Renvoie-lui le défi !', 'You already did better: {t}. Send the challenge back!'), { t: defiTime(mine.t) }) : T(HT('Ton record ici : {t}', 'Your record here: {t}'), { t: defiTime(mine.t) })) + '</p>' : '') +
      '<div class="btn m2go" data-defi="go" role="button">' + T('RELEVER LE DÉFI') + '</div>' +
      '<div class="qchips">' + (won ? '<div class="chip" data-defi="send:' + r.cat + ':' + r.track + '" role="button">' + T('Renvoyer le défi') + '</div>' : '') + '<div class="chip" data-defi="later" role="button">' + T('Plus tard') + '</div></div>' +
      '<small>' + T(HT('Seul en piste, 5 tours, contre sa voiture fantôme. Son meilleur tour est la cible.', 'Alone on track, 5 laps, against their ghost car. Their best lap is the target.')) + '</small>' +
      '<small>' + T(HT('Temps et fantôme déclarés par l\'appareil de ton ami, non vérifiés par le serveur.', 'Time and ghost declared by your friend\'s device, not verified by the server.')) + '</small></div></div>';
  },
  back(G) { G.defiLater(); return true; }
};
/* défi à envoyer */
M2S.defisend = {
  render() {
    const r = Defi.out; if (!r) return '';
    const share = Input.state.touch && !!navigator.share;
    return m2Head(T(HT('DÉFIER UN AMI', 'CHALLENGE A FRIEND'))) + '<div class="m2body dfb"><div class="m2card dfc">' + trackSvg(r.track, 'trk big') + '<p>' + defiWhat(r) + '</p>' +
      '<div class="dft"><small>' + T(HT('Ton temps', 'Your time')) + '</small><strong>' + defiTime(r.t) + '</strong></div>' +
      (Defi.online() ? m2In('defiName', T(HT('Ton nom, affiché à ton ami', 'Your name, shown to your friend')), { max: 20 }).replace('<input ', '<input value="' + escH(Defi.myName()) + '" ') +
        (share ? '<div class="btn m2go" data-defi="share" role="button">' + T(HT('ENVOYER LE LIEN', 'SEND THE LINK')) + '</div><div class="qchips"><div class="chip" data-defi="copy" role="button">' + T(HT('Copier le lien', 'Copy the link')) + '</div></div>'
          : '<div class="btn m2go" data-defi="copy" role="button">' + T(HT('COPIER LE LIEN', 'COPY THE LINK')) + '</div>') +
        '<input id="defiLink" class="m2in dfl" data-fixed readonly hidden aria-label="' + T(HT('Lien du défi', 'Challenge link')) + '">' +
        '<small>' + T(HT('Ton ami ouvre le lien et court tout de suite contre ta voiture fantôme, sans compte.', 'Your friend opens the link and races your ghost car right away, no account needed.')) + '</small>'
        : '<p>' + T(HT('Pour envoyer un lien, joue depuis le site du jeu : ici, il est ouvert comme un simple fichier.', 'To send a link, play from the game\'s website: here it is opened as a plain file.')) + '</p>') + '</div></div>';
  }
};

Object.assign(Game, {
  /* bouton « Défier un ami » ; vide sans record ou sur un circuit dessiné */
  defiChip(cat, track, txt) {
    return GhostShare.mine(cat, track) && Defi.can(cat, track) ? '<div class="chip dfgo" data-defi="send:' + cat + ':' + track + '" role="button">' + (txt || T(HT('Défier un ami sur ce temps', 'Challenge a friend on this time'))) + '</div>' : '';
  },
  defiSend(cat, track) {
    const r = GhostShare.mine(cat, track); if (!r || !Defi.can(cat, track)) return;
    Defi.out = r; Defi.incoming = null; this.showM2('defisend', () => this.showQuick('tt'));
  },
  /* le lien part : copié, ou donné au partage du téléphone ; s'il ne peut pas être copié, il reste affiché et sélectionné */
  defiOut(how) {
    const r = Defi.out; if (!r) return;
    const name = ghName(m2Val('defiName')).slice(0, 20); Defi.setName(name);          // ton nom part chez un ami : filtré comme le chat
    const url = Defi.link(Object.assign({}, r, { name })), text = T(HT('Bats mon temps sur OVALIA : {t} ({k}, {c})', 'Beat my time on OVALIA: {t} ({k}, {c})'), { t: defiTime(r.t), k: T(CAT[r.cat].name), c: T(TRACKS[r.track].name) });
    const show = () => { const e = $('defiLink'); if (e) { e.hidden = false; e.value = url; e.focus(); e.select(); } this.toast(T(HT('Copie le lien affiché', 'Copy the link shown')), 2400); };
    const copy = () => { try { navigator.clipboard.writeText(text + '\n' + url).then(() => this.toast(T(HT('Lien copié : colle-le dans un message', 'Link copied: paste it in a message')), 2400), show); } catch (e) { show(); } };
    if (how === 'share') navigator.share({ text, url }).catch((e) => { if (!e || e.name !== 'AbortError') copy(); }); else copy();
  },
  /* un lien vient d'être ouvert : tout de suite dans les menus, au retour à l'accueil si une course est en cours */
  defiOpen() {
    const r = Defi.incoming; if (!r) return;
    if (this.race.state === 'menu' && !NetRoom.on && !this.cedOpen) { this.hub = null; this.showM2('defi', null); this.m2Render(true); } else this.toast(T(HT('Défi reçu : il t\'attend à l\'accueil', 'Challenge received: it is waiting on the home screen')), 3000);
  },
  defiKeep() { const r = Defi.incoming; Defi.incoming = null; if (!r || r.bad) return null; GhostShare.add(r); quickCfg().ghost = 2; this.persist(); return r; },
  defiLater() {
    const r = this.defiKeep(); this.m2From = null; this.hideM2(); this.showTitle();
    if (r) this.toast(T(HT('Défi gardé dans Contre-la-montre', 'Challenge kept in Time trial')), 2600);
  },
  defiGo() {
    this.m3Restore(); const r = this.defiKeep(); if (!r) return;
    const q = quickCfg(); q.cat = r.cat; delete q.era; q.track = r.track; this.qTab = 'tt'; this.m2From = null; this.hideM2(); this.quickGo();
  },
  /* message au passage de la ligne : l'écart avec le temps à battre */
  defiLap(idx, t) {
    const r = Ghost.rival; if (!r || idx < 1 || !isFinite(t)) return false;
    const n = r.name || T('Anonyme'), d = defiGap(t, r.t);
    if (defiCs(t) >= defiCs(r.t)) { this.toast(T(HT('{t} : il te manque {d} s pour battre {n}', '{t}: {d} s short of beating {n}'), { t: defiTime(t), d, n }), 2600); return true; }
    if (this._ghBeat) return false;
    this._ghBeat = 1; this.m3Award('ghost_beat'); this.toast(T('{n} battu de {d} s !', { d, n }), 3200); return true;
  },
  /* résultats du contre-la-montre : gagné ou perdu contre le fantôme, et le défi à envoyer (appelé par Game.drawResults) */
  resDefi() {
    const s = this.special, rg = $('resGains'); if (!s || s.id !== 'ta' || !s.gk || !this.report || rg.querySelector('.dfr')) return;
    const [cat, track] = s.gk.split(':'), r = Ghost.rival, t = this.player.bestLap, done = r && isFinite(t), won = done && defiCs(t) < defiCs(r.t), n = r && escH(r.name || T('Anonyme'));
    const h = (done ? '<b class="' + (won ? 'ok' : '') + '">' + (won ? T('{n} battu de {d} s !', { n, d: defiGap(t, r.t) }) : T(HT('Il te manque {d} s pour battre {n}', '{d} s short of beating {n}'), { n, d: defiGap(t, r.t) })) + '</b><span>' + n + ' ' + defiTime(r.t) + ' · ' + T('Toi') + ' ' + defiTime(t) + '</span>' : '') +
      this.defiChip(cat, track, won ? T('Renvoyer le défi') : '');
    if (h) rg.insertAdjacentHTML('afterbegin', '<div class="dfr">' + h + '</div>');
  }
});

/* un vrai « click » (pas « pointerdown ») : sur téléphone, le partage et la copie n'ont le droit de partir que là */
document.addEventListener('click', (e) => {
  const el = e.target.closest ? e.target.closest('[data-defi]') : null; if (!el) return;
  const [k, cat, track] = el.dataset.defi.split(':');
  if (k === 'send') Game.defiSend(cat, track); else if (k === 'copy' || k === 'share') Game.defiOut(k); else if (k === 'go') Game.defiGo(); else if (k === 'later') Game.defiLater();
});
window.addEventListener('hashchange', () => { if (Defi.read()) Game.defiOpen(); });
Defi.read();

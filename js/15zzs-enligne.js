'use strict';
/* =====================================================================================================================
   EN LIGNE (1/4) : le pilote en ligne, les appels à la base, la sauvegarde en ligne et l'onglet « En ligne ».

   Tout est facultatif : rien ne part tant que le joueur n'a pas créé son pilote, et le jeu marche pareil sans réseau.
   Pas de compte : un CODE PERSONNEL tiré au hasard (26 lettres et chiffres) reste sur l'appareil, la base n'en garde
   qu'une empreinte. Le même code retrouve le pilote (et sa partie) sur un autre appareil. Il n'est jamais dans la
   sauvegarde exportée (clé à part dans le stockage du navigateur).
   Base : supabase/ovalia-1-en-ligne.sql (tables et fonctions « ovalia_ », à part de celles de Trackigami).
   Essais sans serveur : ?online=local (faux serveur des bancs de test, tools/harness/faux-serveur.js) ; ?online=off coupe tout.
   ===================================================================================================================== */
const ONLINE_CFG = (() => {
  let m = ''; try { m = new URLSearchParams(location.search).get('online') || ''; } catch (e) { m = ''; }
  if (m === 'off') return null;
  if (m === 'local') return { url: location.origin + '/sb', key: 'test', local: true };
  return { url: 'https://vakhnbmqnwvkekwuntbz.supabase.co', key: 'sb_publishable_wBsMno7Qs4N-dM7usIm5OQ_0aEv-N1o' };          // clé PUBLIQUE : la sécurité est dans la base
})();

const ONLINE_ERR = {
  off: 'Le jeu en ligne est coupé.', net: 'Pas de connexion : réessaie un peu plus tard.', rate: 'Trop de demandes : réessaie dans un moment.',
  mod: 'Jeu modifié : recharge la page pour rejouer en ligne.', secret: 'Code personnel invalide : vérifie les lettres.', unknown: 'Ce code ne correspond à aucun pilote.',
  name: 'Pseudo refusé : 2 à 20 caractères : lettres (accents acceptés), chiffres, espaces, points, tirets, apostrophes ou _ — commence par une lettre ou un chiffre.', 'name-taken': 'Ce pseudo est déjà pris : essaie une variante.',
  board: 'Pas de classement pour ce circuit.', week: 'Cette semaine est terminée.', time: 'Temps refusé.', ghost: 'Temps refusé : le tour enregistré ne tient pas debout.', medals: 'Médailles refusées.',
  size: 'Ta partie est trop grosse pour être envoyée.', full: 'Plus de place en ligne pour le moment.', format: 'Sauvegarde en ligne illisible.',
  server: 'Le serveur ne répond pas comme prévu : réessaie plus tard.'
};
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

const Online = {
  cfg: ONLINE_CFG, KEY: 'ovalia.online.v1',
  me: null,                 // { s : code personnel, id, name, auto : envoi auto de la partie, rev / at : dernière version envoyée ou reçue }
  busy: '', msg: null, showCode: false, ask: '', parts: [],
  /* ---------- identité ---------- */
  load() {
    this.me = null;
    try {
      const o = JSON.parse(localStorage.getItem(this.KEY) || 'null');
      if (o && /^[A-Z2-7]{26}$/.test(o.s) && typeof o.id === 'string' && typeof o.name === 'string') this.me = { s: o.s, id: o.id.slice(0, 40), name: o.name.slice(0, 20), auto: o.auto ? 1 : 0, rev: o.rev | 0, at: +o.at || 0, pushT: 0 };
    } catch (e) { this.me = null; }
    return this.me;
  },
  store() {
    try { if (this.me) { const m = this.me; localStorage.setItem(this.KEY, JSON.stringify({ s: m.s, id: m.id, name: m.name, auto: m.auto, rev: m.rev, at: m.at })); } else localStorage.removeItem(this.KEY); } catch (e) { /* stockage bloqué : le pilote vaut pour cette visite */ }
  },
  ready() { return !!(this.cfg && this.me); },
  newSecret() { const b = new Uint8Array(26); crypto.getRandomValues(b); let s = ''; for (const x of b) s += B32[x & 31]; return s; },
  fmtCode(s) { return [s.slice(0, 5), s.slice(5, 10), s.slice(10, 15), s.slice(15, 20), s.slice(20)].join('-'); },
  /* code tapé à la main : espaces, tirets et minuscules ignorés ; 0 → O, 1 → I, 8 → B (les chiffres absents du code) */
  parseCode(t) { const s = String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/0/g, 'O').replace(/1/g, 'I').replace(/8/g, 'B'); return /^[A-Z2-7]{26}$/.test(s) ? s : null; },
  cleanName(n) { const s = String(n || '').replace(/\s+/g, ' ').trim(); return /^[0-9A-Za-zÀ-ÖØ-öø-ÿ][0-9A-Za-zÀ-ÖØ-öø-ÿ ._'-]{1,19}$/.test(s) ? s : null; },
  /* ---------- appels à la base (fonctions « ovalia_ », clé publique seule) ---------- */
  err(code) { const e = new Error('ovalia:' + code); e.code = code; return e; },
  say(e) { const c = e && e.code; return T(ONLINE_ERR[c] || ONLINE_ERR.server); },
  async rpc(fn, args, ms, ka) {          // ka : l'appel survit à la fermeture de la page (keepalive ; le navigateur le limite à 64 Ko)
    if (!this.cfg) throw this.err('off');
    const body = JSON.stringify(args || {});
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = setTimeout(() => { if (ctl) ctl.abort(); }, ms || 15000);
    let r;
    try {
      r = await fetch(this.cfg.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: this.cfg.key, 'Content-Type': 'application/json' }, body, signal: ctl ? ctl.signal : undefined, cache: 'no-store', credentials: 'omit', keepalive: !!ka && body.length < 60000 });
    } catch (e) { throw this.err('net'); } finally { clearTimeout(tm); }
    let txt = ''; try { txt = await r.text(); } catch (e) { txt = ''; }
    let b = null; try { b = txt ? JSON.parse(txt) : null; } catch (e) { b = null; }
    if (!r.ok) { const m = /ovalia:([a-z-]+)/.exec(String((b && (b.message || b.details || b.hint)) || '')); throw this.err(m ? m[1] : r.status === 429 ? 'rate' : 'server'); }
    return b;
  },
  async register(name) {
    const n = this.cleanName(name); if (!n) throw this.err('name');
    const s = this.me ? this.me.s : this.newSecret();
    const r = await this.rpc('ovalia_register', { p_secret: s, p_name: n });
    this.me = Object.assign(this.me || { auto: 0, rev: 0, at: 0, pushT: 0 }, { s, id: String(r.id), name: String(r.name) }); this.store();
    return this.me;
  },
  async restore(code) {
    const s = this.parseCode(code); if (!s) throw this.err('secret');
    const r = await this.rpc('ovalia_me', { p_secret: s });
    this.me = { s, id: String(r.id), name: String(r.name), auto: 0, rev: 0, at: 0, pushT: 0 }; this.store();
    return r;
  },
  async erase() { await this.rpc('ovalia_forget', { p_secret: this.me.s }); this.me = null; this.store(); },
  forget() { this.me = null; this.store(); },
  /* ---------- sauvegarde en ligne : toute la partie (export du jeu), compressée ---------- */
  b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); },
  unb64(t) { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; },
  async pack() {
    const txt = Save.exportText();
    if (typeof CompressionStream !== 'undefined') {
      try { const st = new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip')); return 'gz1.' + this.b64(new Uint8Array(await new Response(st).arrayBuffer())); } catch (e) { /* repli sans compression */ }
    }
    return 'js1.' + txt;
  },
  async unpack(d) {
    d = String(d || '');
    if (d.startsWith('js1.')) return d.slice(4);
    if (d.startsWith('gz1.') && typeof DecompressionStream !== 'undefined') {
      try { const st = new Blob([this.unb64(d.slice(4))]).stream().pipeThrough(new DecompressionStream('gzip')); return await new Response(st).text(); } catch (e) { throw this.err('format'); }
    }
    throw this.err('format');
  },
  /* résumé de la partie, lisible sur l'autre appareil (sans langue : il est mis en mots à l'affichage) */
  label() {
    const L = Save.careers(), c = L[0];
    return JSON.stringify({ c: L.length, n: c && c.driver ? String(c.driver.name || '').slice(0, 24) : '', k: c ? c.cat : '', s: c ? c.season | 0 : 0 }).slice(0, 120);
  },
  labelText(l) {
    let o = null; try { o = JSON.parse(l || 'null'); } catch (e) { o = null; }
    if (!o || typeof o !== 'object') return '';
    if (!o.c) return T('Aucune carrière');
    const k = CAT[o.k] ? T(CAT[o.k].name) : '';
    return T(o.c > 1 ? '{n} carrières' : '{n} carrière', { n: o.c | 0 }) + (o.n ? ' · ' + String(o.n).slice(0, 24) : '') + (k ? ' · ' + k : '') + (o.s ? ' · ' + T('saison {s}', { s: o.s | 0 }) : '');
  },
  async push(force, ka) {
    const data = await this.pack(); if (data.length > 1500000) throw this.err('size');
    const r = await this.rpc('ovalia_save_put', { p_secret: this.me.s, p_data: data, p_rev: force ? -1 : (this.me.rev | 0), p_label: this.label() }, 0, ka);
    if (r && r.conflict) return r;
    this.me.rev = r.rev | 0; this.me.at = Date.parse(r.at) || Date.now(); this.me.pushT = Date.now(); this.store();
    return r;
  },
  async pull() {
    const r = await this.rpc('ovalia_save_get', { p_secret: this.me.s });
    if (!r) return null;
    return { text: await this.unpack(r.data), rev: r.rev | 0, at: Date.parse(r.at) || 0, label: r.label || '' };
  },
  when(t) {
    if (!t) return '';
    const d = new Date(t), now = new Date(), p = (x) => String(x).padStart(2, '0'), hm = p(d.getHours()) + ':' + p(d.getMinutes());
    if (d.toDateString() === now.toDateString()) return T('aujourd\'hui à {h}', { h: hm });
    return T('le {d} à {h}', { d: p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear(), h: hm });
  }
};
Online.load();

/* ---------- onglet « En ligne » de l'écran Course rapide ---------- */
QUICK_TABS.push(['online', 'En ligne']);
QUICK_TITLES.online = 'EN LIGNE';

Object.assign(Game, {
  /* une demande en cours : le bouton affiche « … », un second clic ne relance rien ; l'écran est redessiné à la fin */
  async olRun(id, fn) {
    if (Online.busy) return;
    Online.busy = id; Online.msg = null; this.olRedraw();
    try { const m = await fn(); if (m) Online.msg = { t: m, ok: true }; }
    catch (e) { console.warn('[en ligne]', e && e.code ? e.code : e); Online.msg = { t: Online.say(e), bad: true }; }
    finally { Online.busy = ''; this.olRedraw(); }
  },
  olRedraw() { if (this.quickOpen && this.qTab === 'online') this.renderQuick(); },
  olBtn(id, txt, alt) { const b = Online.busy === id; return '<div class="chip' + (alt ? '' : ' on') + (Online.busy && !b ? ' dim' : '') + '" data-q="' + id + '" role="button">' + (b ? '…' : txt) + '</div>'; },
  olVal(id) { const e = $(id); return e ? e.value : ''; },
  quickOnline() {
    const O = Online, M = O.me;
    const note = O.msg ? '<div class="olmsg' + (O.msg.bad ? ' bad' : '') + '" role="status">' + escH(O.msg.t) + '</div>' : '';
    if (!O.cfg) return [note + this.qSection(T('En ligne'), '<p class="qnote">' + T('Le jeu en ligne est coupé.') + '</p>'), ''];
    for (const p of O.parts) { const v = p.take && p.take(this); if (v) return v; }          // un salon ouvert prend tout l'onglet (15zzv-salon.js)
    if (!M) {
      const L = note + this.qSection(T('Ton pilote en ligne'),
        '<p class="olp">' + T('Choisis un pseudo pour courir avec tes amis, entrer dans les classements du monde et garder ta partie en ligne. Rien n\'est envoyé avant.') + '</p>' +
        '<div class="olrow"><input id="olName" class="qinput" maxlength="20" autocomplete="off" spellcheck="false" placeholder="' + T('Ton pseudo') + '" aria-label="' + T('Ton pseudo') + '">' + this.olBtn('olreg', T('Créer mon pilote')) + '</div>' +
        '<div class="qnote">' + T('2 à 20 caractères : lettres (accents acceptés), chiffres, espaces, points, tirets, apostrophes ou _ — commence par une lettre ou un chiffre. Il sera visible de tous les joueurs.') + '</div>') +
        this.qSection(T('Déjà un pilote ?'),
          '<p class="olp">' + T('Entre ton code personnel pour le retrouver sur cet appareil, avec ta partie.') + '</p>' +
          '<div class="olrow"><input id="olCode" class="qinput olmono" maxlength="40" autocomplete="off" spellcheck="false" placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXXX" aria-label="' + T('Code personnel') + '">' + this.olBtn('olrest', T('Retrouver'), 1) + '</div>');
      const R = '<div class="olside"><div class="olglobe" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg></div>' +
        '<ul class="ollist"><li>' + T('Course entre amis : un code de salon, la même grille, l\'IA complète le plateau') + '</li><li>' + T('Classements du monde au contre-la-montre et aux défis de la semaine') + '</li><li>' + T('Fantômes des meilleurs pilotes') + '</li><li>' + T('Ta partie sauvegardée en ligne, à reprendre sur un autre appareil') + '</li></ul></div>';
      return [L, R];
    }
    let L = note;
    const parts = O.parts.filter((p) => p.L).sort((a, b) => a.order - b.order);
    for (const p of parts) if (p.order < 50) L += p.L(this);
    L += this.olMe() + this.olSave();
    for (const p of parts) if (p.order >= 50) L += p.L(this);
    const side = O.parts.find((p) => p.R);
    const R = '<div class="olcard"><div class="qliv">' + carArt(this) + '<span>' + escH(M.name) + '<small>' + T('Pilote en ligne') + '</small></span></div></div>' + (side ? side.R(this) : '');
    return [L, R];
  },
  olMe() {
    const O = Online, M = O.me;
    let h = '<div class="olrow"><input id="olName" class="qinput" maxlength="20" autocomplete="off" spellcheck="false" value="' + escH(M.name) + '" aria-label="' + T('Ton pseudo') + '">' + this.olBtn('olreg', T('Changer de pseudo'), 1) + '</div>';
    h += '<div class="olsub"><b>' + T('Ton code personnel') + '</b><span>' + T('Il retrouve ton pilote et ta partie sur un autre appareil. Garde-le pour toi.') + '</span></div>';
    h += O.showCode ? '<div class="olcode olmono" id="olCodeV">' + O.fmtCode(M.s) + '</div><div class="qchips">' + this.olBtn('olcopy', T('Copier')) + this.olBtn('olhide', T('Cacher'), 1) + '</div>'
      : '<div class="qchips">' + this.olBtn('olshow', T('Afficher mon code'), 1) + '</div>';
    if (O.ask === 'erase') h += '<div class="olask"><p>' + T('Tout effacer en ligne : ton pseudo, tes temps, tes fantômes et ta partie en ligne. Ta partie sur cet appareil reste.') + '</p><div class="qchips">' + this.olBtn('olerase', T('Oui, tout effacer')) + this.olBtn('olno', T('Annuler'), 1) + '</div></div>';
    else if (O.ask === 'forget') h += '<div class="olask"><p>' + T('Le pilote reste en ligne : sans ton code, tu ne pourras plus le retrouver. Note-le avant.') + '</p><div class="qchips">' + this.olBtn('olforget', T('Oublier sur cet appareil')) + this.olBtn('olno', T('Annuler'), 1) + '</div></div>';
    else h += '<div class="qchips olmore">' + this.olBtn('olask:forget', T('Oublier sur cet appareil'), 1) + this.olBtn('olask:erase', T('Tout effacer en ligne'), 1) + '</div>';
    return this.qSection(T('Ton pilote'), h);
  },
  olSave() {
    const O = Online, M = O.me;
    let h = '<p class="olp">' + T('Toute ta partie (carrières, réglages, records) gardée en ligne, à reprendre sur un autre appareil avec ton code.') + '</p>';
    h += '<div class="olsub"><span>' + (M.at ? T('Dernier échange : {w}', { w: O.when(M.at) }) : T('Rien d\'envoyé depuis cet appareil.')) + '</span></div>';
    if (O.ask === 'conflict' && O.conf) h += '<div class="olask"><p>' + T('La partie en ligne a changé depuis (autre appareil, {w}) : {l}. La remplacer par celle-ci ?', { w: O.when(Date.parse(O.conf.at)), l: escH(O.labelText(O.conf.label) || '—') }) + '</p><div class="qchips">' + this.olBtn('olpushf', T('Remplacer')) + this.olBtn('olpull', T('Récupérer plutôt'), 1) + this.olBtn('olno', T('Annuler'), 1) + '</div></div>';
    else if (O.ask === 'pull' && O.got) h += '<div class="olask"><p>' + T('Partie en ligne envoyée {w} : {l}. Elle remplace ta partie sur cet appareil.', { w: O.when(O.got.at), l: escH(O.labelText(O.got.label) || '—') }) + '</p><div class="qchips">' + this.olBtn('olimp', T('Remplacer ma partie')) + this.olBtn('olno', T('Annuler'), 1) + '</div></div>';
    else h += '<div class="qchips">' + this.olBtn('olpush', T('Envoyer ma partie')) + this.olBtn('olpull', T('Récupérer ma partie'), 1) + '</div>';
    h += '<div class="srow olauto"><div class="sl"><b>' + T('Envoi automatique') + '</b><small>' + T('Après chaque changement (jamais pendant que tu roules) et quand tu quittes le jeu') + '</small></div>' + this.qChips('olauto', [[0, T('Non')], [1, T('Oui')]], M.auto ? 1 : 0) + '</div>';
    return this.qSection(T('Sauvegarde en ligne'), h);
  },
  olAct(k, v) {
    const O = Online;
    if (k === 'olreg') {
      const n = this.olVal('olName'), was = O.me && O.me.name;
      if (!O.cleanName(n)) { O.msg = { t: T(ONLINE_ERR.name), bad: true }; this.olRedraw(); return true; }
      if (was && O.cleanName(n) === was) return true;
      this.olRun('olreg', async () => { await O.register(n); return was ? T('Pseudo changé : {n}', { n: O.me.name }) : T('Bienvenue, {n} ! Ton pilote est prêt.', { n: O.me.name }); });
      return true;
    }
    if (k === 'olrest') {
      const c = this.olVal('olCode'); if (!O.parseCode(c)) { O.msg = { t: T(ONLINE_ERR.secret), bad: true }; this.olRedraw(); return true; }
      this.olRun('olrest', async () => { const r = await O.restore(c); if (r && r.save) { O.ask = ''; O.got = null; const g = await O.pull(); if (g) { O.got = g; O.ask = 'pull'; } } return T('Pilote retrouvé : {n}', { n: O.me.name }); });
      return true;
    }
    if (!O.me) return false;
    if (k === 'olshow') { O.showCode = true; this.olRedraw(); return true; }
    if (k === 'olhide') { O.showCode = false; this.olRedraw(); return true; }
    if (k === 'olcopy') {
      const code = O.fmtCode(O.me.s), ok = () => this.toast(T('Code copié'), 1400), ko = () => this.toast(T('Copie impossible : recopie-le à la main'), 2200);
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(ok, ko); else ko(); } catch (e) { ko(); }
      return true;
    }
    if (k === 'olask') { O.ask = v; this.olRedraw(); return true; }
    if (k === 'olno') { O.ask = ''; O.conf = null; O.got = null; this.olRedraw(); return true; }
    if (k === 'olforget') { O.ask = ''; O.forget(); O.showCode = false; O.msg = { t: T('Pilote oublié sur cet appareil.'), ok: true }; this.olRedraw(); return true; }
    if (k === 'olerase') { this.olRun('olerase', async () => { await O.erase(); O.ask = ''; O.showCode = false; return T('Tout est effacé en ligne.'); }); return true; }
    if (k === 'olauto') { O.me.auto = +v ? 1 : 0; O.store(); this.olRedraw(); return true; }
    if (k === 'olpush' || k === 'olpushf') {
      this.olRun(k, async () => { const r = await O.push(k === 'olpushf'); if (r && r.conflict) { O.conf = r; O.ask = 'conflict'; return ''; } O.ask = ''; O.conf = null; return T('Partie envoyée.'); });
      return true;
    }
    if (k === 'olpull') {
      this.olRun('olpull', async () => { O.conf = null; const g = await O.pull(); if (!g) { O.ask = ''; return T('Aucune partie en ligne pour l\'instant.'); } O.got = g; O.ask = 'pull'; return ''; });
      return true;
    }
    if (k === 'olimp') {
      const g = O.got; if (!g) return true;
      O.ask = ''; O.got = null;
      const r = Save.importText(g.text);
      if (!r.ok) { O.msg = { t: T(ONLINE_ERR.format), bad: true }; this.olRedraw(); return true; }
      this.root = Save.load(); this.linkCareer(); this.setMode('quick'); this.gridMode = null; Input.setKeys(Save.keys);          // comme l'import d'un fichier (Game.doImport)
      this.applyUpgrades(this.player); this.applyOptions(); this.applyPaint && this.applyPaint();
      O.me.rev = g.rev; O.me.at = g.at || Date.now(); O.store();
      O.msg = { t: T('Partie récupérée.'), ok: true }; this.olRedraw(); return true;
    }
    return false;
  },
  /* envoi automatique après une course (au plus toutes les 2 min ; une partie changée ailleurs n'est jamais écrasée sans le demander) */
  olAutoPush() {
    const O = Online, M = O.me;
    if (!O.cfg || !M || !M.auto || O.busy || O._auto || Date.now() - (M.pushT || 0) < 120000) return;
    O._auto = true;
    O.push(false).then((r) => { if (r && r.conflict) { M.auto = 0; O.store(); this.toast(T('Envoi automatique arrêté : ta partie en ligne a changé sur un autre appareil'), 3200); } })
      .catch((e) => { M.pushT = Date.now(); console.warn('[en ligne] envoi auto', e && e.code); })
      .finally(() => { O._auto = false; });
  }
});

/* ---------- branchements ---------- */
{
  const G = Game;
  const rq = G.renderQuick;
  G.renderQuick = function () {
    if (this.qTab !== 'online') return rq.call(this);
    const tab = this.qTab;
    { const tt = $('qkTitle'); if (tt) tt.textContent = T(QUICK_TITLES[tab]); }
    $('qkTabs').innerHTML = QUICK_TABS.map(([id, n]) => '<div class="qtab' + (id === tab ? ' on' : '') + '" data-q="tab:' + id + '" role="tab" aria-selected="' + (id === tab) + '">' + T(n) + '</div>').join('');
    const x = this.quickOnline(), body = $('qkBody'), f = document.activeElement, fid = f && f.id && body.contains(f) ? f.id : '', fv = fid ? f.value : null;
    body.innerHTML = '<div class="qmain ol">' + x[0] + '</div><div class="qside ol">' + x[1] + '</div>';
    if (fid) { const e = $(fid); if (e) { if (fv != null && e.value !== fv && Online.busy) e.value = fv; try { e.focus({ preventScroll: true }); } catch (er) {} } }          // le champ où l'on tapait garde la main
  };
  const qa = G.quickAct;
  G.quickAct = function (a, el) {
    const i = a.indexOf(':'), k = i < 0 ? a : a.slice(0, i), v = i < 0 ? '' : a.slice(i + 1);
    if (k === 'tab' && v !== 'online') { Online.msg = null; Online.ask = ''; }
    if (k.startsWith('ol')) {
      if (this.olAct(k, v, el)) return;
      for (const p of Online.parts) if (p.act && p.act(this, k, v, el)) return;
      return;
    }
    return qa.call(this, a, el);
  };
  const qg = G.quickGo;
  G.quickGo = function () {
    if (this.qTab !== 'online') return qg.call(this);
    if (!Online.cfg) return;
    if (!Online.me) { this.olAct('olreg'); return; }
    for (const p of Online.parts) if (p.go && p.go(this)) return;
  };
  /* Entrée dans un champ de l'onglet : le bouton qui va avec */
  const ENTER = { olName: 'olreg', olCode: 'olrest' };
  Online.enter = ENTER;
  $('quick').addEventListener('keyup', (e) => {          // (keyup : l'appui des champs de texte est arrêté plus haut, 15q-custom.js, pour que les lettres ne pilotent pas la voiture)
    if (e.key !== 'Enter' || !e.target || !e.target.id || !ENTER[e.target.id]) return;
    e.preventDefault(); G.quickAct(ENTER[e.target.id], e.target);
  });
  /* accueil : tuile « EN LIGNE » */
  const t = $('tOnline'); if (t) t.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); G.showQuick('online'); });
  /* envoi automatique de la partie après chaque course réglée */
  const st = G.settle;
  G.settle = function () { const r = st.apply(this, arguments); try { this.olAutoPush(); } catch (e) { /* jamais bloquant */ } return r; };
}

Object.assign(I18N.en, {
  'En ligne': 'Online', 'EN LIGNE': 'ONLINE', 'Sauvegarde en ligne': 'Online save',
  'Le jeu en ligne est coupé.': 'Online play is switched off.', 'Pas de connexion : réessaie un peu plus tard.': 'No connection: try again a bit later.',
  'Trop de demandes : réessaie dans un moment.': 'Too many requests: try again in a moment.', 'Code personnel invalide : vérifie les lettres.': 'Invalid personal code: check the letters.',
  'Ce code ne correspond à aucun pilote.': 'This code matches no driver.', 'Pseudo refusé : 2 à 20 caractères : lettres (accents acceptés), chiffres, espaces, points, tirets, apostrophes ou _ — commence par une lettre ou un chiffre.': 'Name refused: 2 to 20 characters: letters (accents allowed), digits, spaces, dots, dashes, apostrophes or _ — starts with a letter or a digit.',
  'Ce pseudo est déjà pris : essaie une variante.': 'This name is taken: try a variant.', 'Pas de classement pour ce circuit.': 'No leaderboard for this track.',
  'Cette semaine est terminée.': 'This week is over.', 'Temps refusé.': 'Time refused.', 'Temps refusé : le tour enregistré ne tient pas debout.': 'Time refused: the recorded lap does not add up.', 'Médailles refusées.': 'Medals refused.',
  'Ta partie est trop grosse pour être envoyée.': 'Your game is too big to upload.', 'Plus de place en ligne pour le moment.': 'No room left online for now.',
  'Sauvegarde en ligne illisible.': 'Online save unreadable.', 'Le serveur ne répond pas comme prévu : réessaie plus tard.': 'The server did not answer as expected: try again later.',
  'Aucune carrière': 'No career', '{n} carrière': '{n} career', '{n} carrières': '{n} careers', 'saison {s}': 'season {s}',
  'aujourd\'hui à {h}': 'today at {h}', 'le {d} à {h}': 'on {d} at {h}',
  'Ton pilote en ligne': 'Your online driver', 'Choisis un pseudo pour courir avec tes amis, entrer dans les classements du monde et garder ta partie en ligne. Rien n\'est envoyé avant.': 'Pick a name to race with friends, enter the world leaderboards and keep your game online. Nothing is sent before.',
  'Ton pseudo': 'Your name', 'Créer mon pilote': 'Create my driver', '2 à 20 caractères : lettres (accents acceptés), chiffres, espaces, points, tirets, apostrophes ou _ — commence par une lettre ou un chiffre. Il sera visible de tous les joueurs.': '2 to 20 characters: letters (accents allowed), digits, spaces, dots, dashes, apostrophes or _ — starts with a letter or a digit. Every player will see it.',
  'Déjà un pilote ?': 'Already have a driver?', 'Entre ton code personnel pour le retrouver sur cet appareil, avec ta partie.': 'Enter your personal code to get it back on this device, with your game.',
  'Code personnel': 'Personal code', 'Retrouver': 'Restore',
  'Course entre amis : un code de salon, la même grille, l\'IA complète le plateau': 'Race with friends: a room code, the same grid, AI fills the field',
  'Classements du monde au contre-la-montre et aux défis de la semaine': 'World leaderboards in time trial and weekly challenges', 'Fantômes des meilleurs pilotes': 'Ghosts of the best drivers',
  'Ta partie sauvegardée en ligne, à reprendre sur un autre appareil': 'Your game saved online, to pick up on another device',
  'Pilote en ligne': 'Online driver', 'Changer de pseudo': 'Change name', 'Ton code personnel': 'Your personal code',
  'Il retrouve ton pilote et ta partie sur un autre appareil. Garde-le pour toi.': 'It brings back your driver and your game on another device. Keep it to yourself.',
  'Copier': 'Copy', 'Cacher': 'Hide', 'Afficher mon code': 'Show my code',
  'Tout effacer en ligne : ton pseudo, tes temps, tes fantômes et ta partie en ligne. Ta partie sur cet appareil reste.': 'Erase everything online: your name, times, ghosts and online game. Your game on this device stays.',
  'Oui, tout effacer': 'Yes, erase everything', 'Annuler': 'Cancel',
  'Le pilote reste en ligne : sans ton code, tu ne pourras plus le retrouver. Note-le avant.': 'The driver stays online: without your code you cannot get it back. Write it down first.',
  'Oublier sur cet appareil': 'Forget on this device', 'Tout effacer en ligne': 'Erase everything online', 'Ton pilote': 'Your driver',
  'Toute ta partie (carrières, réglages, records) gardée en ligne, à reprendre sur un autre appareil avec ton code.': 'Your whole game (careers, settings, records) kept online, to pick up on another device with your code.',
  'Dernier échange : {w}': 'Last sync: {w}', 'Rien d\'envoyé depuis cet appareil.': 'Nothing sent from this device yet.',
  'La partie en ligne a changé depuis (autre appareil, {w}) : {l}. La remplacer par celle-ci ?': 'The online game changed since (another device, {w}): {l}. Replace it with this one?',
  'Remplacer': 'Replace', 'Récupérer plutôt': 'Download instead',
  'Partie en ligne envoyée {w} : {l}. Elle remplace ta partie sur cet appareil.': 'Online game uploaded {w}: {l}. It replaces your game on this device.',
  'Remplacer ma partie': 'Replace my game', 'Envoyer ma partie': 'Upload my game', 'Récupérer ma partie': 'Download my game',
  'Envoi automatique': 'Automatic upload', 'Après chaque course, au plus toutes les deux minutes': 'After each race, at most every two minutes',
  'Pseudo changé : {n}': 'Name changed: {n}', 'Bienvenue, {n} ! Ton pilote est prêt.': 'Welcome, {n}! Your driver is ready.', 'Pilote retrouvé : {n}': 'Driver restored: {n}',
  'Code copié': 'Code copied', 'Copie impossible : recopie-le à la main': 'Cannot copy: write it down by hand', 'Pilote oublié sur cet appareil.': 'Driver forgotten on this device.',
  'Tout est effacé en ligne.': 'Everything is erased online.', 'Partie envoyée.': 'Game uploaded.', 'Aucune partie en ligne pour l\'instant.': 'No online game yet.',
  'Partie récupérée.': 'Game downloaded.', 'Envoi automatique arrêté : ta partie en ligne a changé sur un autre appareil': 'Automatic upload stopped: your online game changed on another device',
  'Amis, classements, sauvegarde': 'Friends, leaderboards, save'
});

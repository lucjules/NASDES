'use strict';
/* =====================================================================
   REPLAYS GARDÉS (docs/REPLAYS.md)
   Avant : le replay d'une course disparaissait au départ suivant. Ici, une course se garde sur l'appareil, se retrouve dans une liste après
   avoir fermé le jeu, se revoit avec toutes les caméras, les temps forts et le mode photo, et s'efface.
   - Rangement : IndexedDB « ovalia-replays ». « meta » : ce que montre la liste ; « data » : les positions, compressées (environ six fois
     plus petites). Rien ne va dans la sauvegarde du jeu, ni en ligne.
   - Limite : 20 replays et 60 Mo (10 et 25 Mo sur téléphone). Au-delà, le jeu propose de remplacer le plus ancien ; il n'efface rien seul.
   - Revoir : on relance le même circuit, avec les mêmes voitures (Game.special = { id: 'rejeu' }), puis on ouvre le replay. Rien n'est joué,
     rien n'est compté. À la fermeture, on revient à la liste.
   ===================================================================== */
/* ---------- compression : chaque valeur est arrondie à un pas trop fin pour l'œil, puis on n'écrit que la variation de sa variation ---------- */
const RepPack = (() => {
  /* pas de chaque valeur de Replay.put : x, z (2 mm), cap, présente, roulis, hauteur du tonneau, abscisse, vol, cabrage */
  const Q = [512, 512, 8192, 1, 1024, 1024, 64, 512, 4096];
  /* S : ce que rend Replay.grab ; idx : les voitures à garder. Une pause entre deux voitures : l'écran ne se fige pas */
  async function pack(S, idx) {
    const { NV, nc, n, chunks, CHUNK } = S, out = [], tmp = new Uint8Array(n * 5 + 16); let size = 0;
    for (const c of idx) {
      for (let k = 0; k < NV; k++) {
        const q = Q[k]; let p = 0, a = 0, b = 0, zero = 0;
        const num = (v) => { while (v > 127) { tmp[p++] = v & 127 | 128; v >>>= 7; } tmp[p++] = v; }, flush = () => { if (zero) { tmp[p++] = 0; num(zero - 1); zero = 0; } };
        for (let i = 0; i < n; i++) {
          let v = chunks[(i / CHUNK) | 0][(i % CHUNK) * nc * NV + c * NV + k]; v = isFinite(v) ? Math.round(v * q) : a;
          const d = v - 2 * a + b; b = a; a = v;
          if (!d) { zero++; continue; } flush(); num(((d << 1) ^ (d >> 31)) >>> 0);          // une suite de zéros (voiture droite, posée au sol) tient en deux octets
        }
        flush(); out.push(tmp.slice(0, p)); size += p;
      }
      await new Promise((r) => setTimeout(r));
    }
    const all = new Uint8Array(size); let o = 0; for (const x of out) { all.set(x, o); o += x.length; } return all;
  }
  function unpack(buf, idx, n, NV, nc, CHUNK) {
    const chunks = []; for (let i = 0; i < n; i += CHUNK) chunks.push(new Float32Array(CHUNK * nc * NV)); let p = 0;
    const num = () => { let v = 0, s = 0, x; do { if (p >= buf.length) throw new Error('replay coupé'); x = buf[p++]; v += (x & 127) * Math.pow(2, s); s += 7; } while (x & 128); return v; };
    for (const c of idx) for (let k = 0; k < NV; k++) {
      const q = Q[k]; let a = 0, b = 0, zero = 0;
      for (let i = 0; i < n; i++) {
        let d = 0; if (zero) zero--; else { const u = num(); if (u) d = u % 2 ? -(u + 1) / 2 : u / 2; else zero = num(); }
        const v = d + 2 * a - b; b = a; a = v; if (c < nc) chunks[(i / CHUNK) | 0][(i % CHUNK) * nc * NV + c * NV + k] = v / q;
      }
    }
    return chunks;
  }
  return { pack, unpack };
})();

const Rejeux = (() => {
  const G = Game, V = 1, MB = 1048576, NAME = 'ovalia-replays';
  const max = () => (Gfx.touch() ? 10 : 20), cap = () => (Gfx.touch() ? 25 : 60) * MB;
  let list = [], ready = false, dbP = null, busy = false, kept = { uid: -1, st: '' }, now = null;          // kept : la course en mémoire est-elle gardée ? ; now : la fiche du replay gardé qu'on regarde

  /* ---------- rangement ---------- */
  function db() {
    return dbP || (dbP = new Promise((ok, ko) => {
      const r = indexedDB.open(NAME, 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('meta', { keyPath: 'id' }); r.result.createObjectStore('data', { keyPath: 'id' }); };
      r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dbP = null; }; ok(r.result); }; r.onerror = () => ko(r.error); r.onblocked = () => ko(new Error('base occupée'));
    }).catch((e) => { dbP = null; throw e; }));
  }
  /* une opération : fn reçoit les deux tiroirs ; la promesse attend que tout soit vraiment écrit */
  const tx = async (mode, fn) => { const d = await db(); return new Promise((ok, ko) => { const t = d.transaction(['meta', 'data'], mode); let r = null; t.oncomplete = () => ok(r && 'result' in r ? r.result : null); t.onabort = t.onerror = () => ko(t.error || new Error('écriture refusée')); r = fn(t.objectStore('meta'), t.objectStore('data')); }); };
  async function load() { try { list = (await tx('readonly', (m) => m.getAll())).filter((x) => x && x.id).sort((a, b) => b.at - a.at); } catch (e) { list = []; } ready = true; tile(); return list; }
  const used = () => list.reduce((a, x) => a + (x.size || 0), 0);
  const del = (id) => tx('readwrite', (m, d) => { m.delete(id); d.delete(id); return null; }).then(load);
  const clear = () => tx('readwrite', (m, d) => { m.clear(); d.clear(); return null; }).then(load);

  /* ---------- garder la course en mémoire ---------- */
  /* repère du tracé : si le circuit a été redessiné depuis, les voitures rouleraient dans l'herbe */
  const sig = () => { const f = {}, o = [Math.round(Track.total)]; for (let i = 0; i < 12; i++) { Track.frame(Track.total * i / 12, f); o.push(Math.round(f.x), Math.round(f.z)); } return o; };
  const same = (a, b) => Array.isArray(a) && a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= 2);
  const plain = (v) => JSON.parse(JSON.stringify(v));          // copie sans rien d'autre que des données
  /* le modèle : son rang parmi ceux de l'époque, le seul numéro qui ne bouge pas quand le jeu gagne des modèles */
  const mdlOut = (c) => { const E = Modeles.eras(c.kind); return E ? Math.max(0, E.indexOf(c.mdl | 0)) : c.mdl | 0; }, mdlIn = (kind, m) => { const E = Modeles.eras(kind); return E ? E[(m | 0) % E.length] : Modeles.fit(kind, m); };
  const look = (c) => ({ i: c.idx, k: c.kind || 'stock', m: mdlOut(c), c: c.color, a: c.accent, n: c.num, nm: c === G.player && c.name === T('Toi') ? '' : c.name, tg: c.tag, tm: c.tm, cp: c.comp | 0, cl: c.cls | 0, fk: c.fk || '', sp: c.spo || null, lv: c.livery || null, r: c.rank | 0, o: c.out ? 1 : 0 });
  function modeName() {
    if (G.netRun) return 'En ligne'; if (G.mode === 'career') return 'Carrière'; if (G.special) return specialName(G.special.id) || 'Course rapide';
    return G.champRun ? 'Championnat' : 'Course rapide';
  }
  /* photographie de la course, prise d'un coup : la suite (compression, écriture) peut durer pendant que le joueur passe à autre chose */
  function snap() {
    const S = Replay.grab(), D = G.curDisc || DISC.stock, e = Epoques.now(D.id), cars = G.cars.filter((c) => !c.absent), p = G.player;
    const meta = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), v: V, at: Date.now(), track: Track.def.id, name: Track.def.name, user: Track.def.user ? 1 : 0, disc: D.real || D.id, era: e ? Epoques.keep(D.id, e.id) : '', fun: Fun.party() ? 2 : KartFun.active() ? 1 : 0, fcfg: Fun.active() ? Object.assign({ sd: G.seed % 9973 }, Fun.C) : undefined, mode: modeName(), dur: Math.round(S.n * Replay.STEP), rank: p.rank, out: p.out || p.retired ? 1 : 0, n: cars.length, size: 0 };
    const data = plain({ id: meta.id, sig: sig(), n: S.n, NV: S.NV, base: S.base, events: S.events, amb: S.amb, idx: cars.map((c) => c.idx), cars: cars.map(look), field: PitLayout.want.n,
      sky: G.raceSky(), path: Amb.path, wx: { rain: Weather.rain, wet: Weather.wet, dry: Weather.dry, windX: Weather.windX, windZ: Weather.windZ, windSpd: Weather.windSpd, tAir: Weather.tAir, tTrack: Weather.tTrack }, moments: Moments.list });
    return { S, meta, data };
  }
  const state = () => (kept.uid === Replay.uid ? kept.st : ''), setState = (uid, st) => { kept = { uid, st }; paint(); };
  const full = (more) => list.length >= max() || used() + more > cap();
  /* bouton « Garder le replay » : un appui enregistre ; si la place manque, un deuxième appui remplace le plus ancien */
  async function keep() {
    const uid = Replay.uid, st = state(); if (busy || now || !Replay.available() || st === 'ok' || st === 'run') return false;
    busy = true;
    try {
      if (!ready) await load();
      if (st !== 'full' && full(0)) { setState(uid, 'full'); return false; }
      if (uid !== Replay.uid) return false;
      const X = snap(); setState(uid, 'run');
      X.data.buf = await RepPack.pack(X.S, X.data.idx); X.meta.size = X.data.buf.length + 2 * JSON.stringify(X.data.cars).length + X.data.moments.length * 100;
      if (st !== 'full' && full(X.meta.size)) { setState(uid, 'full'); return false; }
      const old = []; let left = used() + X.meta.size; for (let i = list.length - 1; i >= 0 && (list.length - old.length >= max() || left > cap()); i--) { old.push(list[i].id); left -= list[i].size || 0; }
      await tx('readwrite', (m, d) => { for (const id of old) { m.delete(id); d.delete(id); } m.put(X.meta); d.put(X.data); return null; });
      await load(); setState(uid, 'ok'); G.toast(T('Replay gardé : il est dans « Mes replays », à l\'accueil'), 2600); return true;
    } catch (e) {
      console.warn('replay', e); setState(uid, ''); G.toast(T(e && e.name === 'QuotaExceededError' ? 'Plus de place sur cet appareil : efface un replay gardé' : 'Ce navigateur ne laisse pas garder de replay'), 3200); return false;
    } finally { busy = false; }
  }
  const KEEP = { '': 'GARDER LE REPLAY', run: 'ENREGISTREMENT…', ok: '✓ REPLAY GARDÉ', full: 'PLACE PLEINE : REMPLACER LE PLUS ANCIEN ?' };
  const keepHtml = () => '<div class="btn sm alt hlgo rjk' + (state() === 'ok' ? ' done' : '') + '" role="button" data-hl="keep">' + T(KEEP[state()]) + '</div>';
  /* le bouton de la barre du replay, et celui des résultats (redessiné par Game.resHl) */
  function paint() { const b = $('rpKeep'); if (b) { b.textContent = T({ '': 'GARDER', run: '…', ok: '✓ GARDÉ', full: 'REMPLACER LE PLUS ANCIEN ?' }[state()]); b.classList.toggle('done', state() === 'ok'); } }

  /* ---------- la liste (accueil → Mes replays) ---------- */
  function tile() {
    const t = $('tReplays'); if (!t) return; t.hidden = !list.length; $('tReplaysSub').textContent = list.length > 1 ? T('{n} gardés', { n: list.length }) : T('1 gardé');
    if (G.panelOpen && G.panelKind === 'replays') G.renderPanel();
  }
  const mo = (b) => { const s = Math.max(0.1, b / MB).toFixed(1); return (I18N.lang === 'en' ? s : s.replace('.', ',')) + ' ' + T('Mo'); };
  const when = (t) => { try { return new Date(t).toLocaleString(I18N.lang === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
  const trackName = (m) => (TRACKS[m.track] ? T(TRACKS[m.track].name) : m.name || '?');
  const discName = (m) => { const D = DISC[m.disc], e = m.era && Epoques.get(m.disc, m.era); return (m.fun ? T(m.fun === 2 ? 'Course fun' : 'Kart fun') : D ? T(D.name) : m.disc) + (e ? ' · ' + T(e.name) : ''); };
  let ask = '';          // « Effacer » demande un deuxième appui
  function panel(L, R) {
    $('pnTitle').textContent = T('MES REPLAYS'); $('pnSub').textContent = T('{n} sur {m} · {a} sur {b}', { n: list.length, m: max(), a: mo(used()), b: Math.round(cap() / MB) + ' ' + T('Mo') });
    const btn = (k, t, cls) => '<div class="chip' + (cls || '') + '" data-pn="' + k + '" role="button">' + T(t) + '</div>';
    L.innerHTML = list.length ? list.map((m) => '<div class="calrow rjr">' + trackSvg(m.track, 'trk') + '<div><span>' + escH(trackName(m)) + '</span><small>' + escH(discName(m) + ' · ' + T(m.mode) + ' · ' + (m.out ? T('Abandon') : ord(m.rank) + ' / ' + m.n)) + '</small><small>' + escH(when(m.at) + ' · ' + fmtTime(m.dur).replace(/[.,]\d+$/, '') + ' · ' + mo(m.size)) + '</small></div>' + btn('rj.play:' + m.id, 'Revoir', ' on') + btn('rj.del:' + m.id, ask === m.id ? 'Sûr ?' : 'Effacer', ask === m.id ? ' danger' : '') + '</div>').join('')
      : '<div class="pcard"><div class="note">' + T('Aucun replay gardé pour l\'instant.') + '</div></div>';
    R.innerHTML = '<div class="pcard rjn"><h3>' + T('GARDER UNE COURSE') + '</h3><div class="note">' + T('À l\'arrivée d\'une course, appuie sur « Garder le replay ». Tu la retrouves ici, même après avoir fermé le jeu, avec toutes les caméras et le mode photo.') + '</div><div class="note">' + T('Les replays restent sur cet appareil. Effacer les données du navigateur les efface aussi.') + '</div></div>' + (list.length > 1 ? '<div class="chips">' + btn('rj.all', ask === 'all' ? 'Sûr ? Tout effacer' : 'Effacer tous les replays', ask === 'all' ? ' danger' : '') + '</div>' : '');
  }
  function act(a) {
    const [k, id] = a.split(':'); if (k === 'rj.play') { ask = ''; play(id); return; }
    const w = k === 'rj.all' ? 'all' : id; if (ask !== w) { ask = w; G.renderPanel(); setTimeout(() => { if (ask === w) { ask = ''; if (G.panelOpen && G.panelKind === 'replays') G.renderPanel(); } }, 3500); return; }
    ask = ''; (w === 'all' ? clear() : del(w)).then(() => G.toast(T(w === 'all' ? 'Replays effacés' : 'Replay effacé'), 1400)).catch(() => G.toast(T('Impossible d\'effacer ce replay'), 2000));
  }
  function show() { G.openPanel('replays', () => { if (!G.titleOpen) G.showTitle(); }); if (!ready) load(); }

  /* ---------- revoir ---------- */
  async function play(id) {
    const m = list.find((x) => x.id === id); if (!m || busy) return false; busy = true;
    try {
      if (m.v !== V || !DISC[m.disc]) { G.toast(T('Ce replay vient d\'une autre version du jeu : il ne peut pas être relu'), 3200); return false; }
      if (!TRACKS[m.track]) { G.toast(T('Le circuit « {t} » n\'existe plus : ce replay ne peut pas être relu', { t: m.name }), 3600); return false; }
      const D = await tx('readonly', (a, d) => d.get(id)); if (!D) throw new Error('replay absent');
      if (m.fcfg && m.fcfg.jeu === 2) await Idees.charge();          // replay d'une idée fun : ses règles et son décor
      const chunks = RepPack.unpack(D.buf, D.idx, D.n, D.NV, G.cars.length, Replay.CHUNK);
      await new Promise((ok, ko) => G.loaded(() => { try { open(m, D, chunks); ok(); } catch (e) { ko(e); } }));
      return !!now;
    } catch (e) { console.warn('replay', e); if (now) close(); G.toast(T('Ce replay est abîmé : il ne peut pas être relu'), 3200); return false; } finally { busy = false; }
  }
  function open(m, D, chunks) {
    G.panelThen = null; G.closePanel(); G.hideTitle(); G.endSpecial(); G.setMode('quick');
    now = m; G.special = { id: 'rejeu', track: m.track, era: m.era, sky: D.sky, fun: m.fun, fcfg: m.fcfg, n: D.field }; G.trackOverride = m.track; G.raceDiscId = m.disc;
    G.startRace(1);
    if (Track.def.id !== m.track || !same(D.sig, sig())) { close(); G.toast(T('Le circuit « {t} » a changé depuis : ce replay ne peut pas être relu', { t: trackName(m) }), 3600); return; }
    dress(D); Object.assign(Weather, D.wx); if (D.path) Amb.setPath(G, D.path.path, D.path.k); Moments.load(D.moments);
    const R = G.race; R.state = 'finished'; R.endT = 99; G._podDone = true;          // la course est finie : ni feux, ni podium, ni résultats
    Replay.load({ chunks, n: D.n, NV: D.NV, base: D.base, events: D.events, amb: D.amb }, G.cars);
    document.body.classList.add('rejeu'); if (!G.openReplay()) throw new Error('replay vide');
  }
  /* chaque voiture reprend l'allure qu'elle avait : modèle, couleurs, numéro, nom, sponsors, casque ; les autres quittent la piste */
  function dress(D) {
    const by = new Map(D.cars.map((L) => [L.i, L]));
    for (const c of G.cars) {
      const L = by.get(c.idx); c.absent = !L; c.gone = !L; c.out = false; c.group.visible = !!L; if (!L) continue;
      Object.assign(c, { color: L.c, accent: L.a, num: L.n, tm: L.tm, comp: L.cp, cls: L.cl, fk: L.fk, rank: L.r, spoFix: L.sp, rjMdl: mdlIn(L.k, L.m), fxPal: null, _paintSig: null }); if (c === G.player) c.rjNm = L.nm; else { c.name = L.nm; c.tag = L.tg; }          // le nom du joueur est celui de son pilote : 15-game.js
      rebuildCar(c, L.k, L.lv ? Object.assign({}, L.lv, { mdl: c.rjMdl }) : undefined);
    }
    G.order = G.cars.filter((c) => !c.absent).sort((a, b) => a.rank - b.rank); G.fieldN = G.order.length; PitPaint.paint(G); if (Look.level >= 0) Look.reapply(G);
  }
  /* fermeture (bouton, Échap) : le jeu remet sa propre grille en place, puis la liste revient */
  function leave() { if (now) G.loaded(() => { close(); show(); }); }
  function close() {
    if (!now) return; now = null; document.body.classList.remove('rejeu'); if (Replay.on.v) G.closeReplay(true);
    for (const c of G.cars) { delete c.rjMdl; delete c.rjNm; c.spoFix = null; c.cls = 0; c._paintSig = null; if (c !== G.player) c.color = -1; }          // couleur impossible : startRace refait chaque carrosserie
    G.goHome();
  }

  return { keep, keepHtml, paint, panel, act, show, play, leave, load, del, clear, state, max, cap, used, get list() { return list; }, get now() { return now; }, get busy() { return busy; } };
})();

/* ---------- branchements : l'accueil et la barre du replay ---------- */
{
  const tap = (id, fn) => $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
  tap('tReplays', () => Rejeux.show()); tap('rpKeep', () => Rejeux.keep());
  Rejeux.load();
}

Object.assign(I18N.en, {
  'MES REPLAYS': 'MY REPLAYS', '{n} gardés': '{n} kept', '1 gardé': '1 kept', '{n} sur {m} · {a} sur {b}': '{n} of {m} · {a} of {b}', 'Mo': 'MB', 'Revoir': 'Watch', 'Sûr ?': 'Sure?', 'Sûr ? Tout effacer': 'Sure? Delete all', 'Effacer tous les replays': 'Delete all replays',
  'Aucun replay gardé pour l\'instant.': 'No replay kept yet.', 'GARDER UNE COURSE': 'KEEPING A RACE',
  'À l\'arrivée d\'une course, appuie sur « Garder le replay ». Tu la retrouves ici, même après avoir fermé le jeu, avec toutes les caméras et le mode photo.': 'At the end of a race, press “Keep replay”. You will find it here, even after closing the game, with every camera and photo mode.',
  'Les replays restent sur cet appareil. Effacer les données du navigateur les efface aussi.': 'Replays stay on this device. Clearing the browser data deletes them too.',
  'GARDER LE REPLAY': 'KEEP REPLAY', 'ENREGISTREMENT…': 'SAVING…', '✓ REPLAY GARDÉ': '✓ REPLAY KEPT', 'PLACE PLEINE : REMPLACER LE PLUS ANCIEN ?': 'FULL: REPLACE THE OLDEST?', 'GARDER': 'KEEP', '✓ GARDÉ': '✓ KEPT', 'REMPLACER LE PLUS ANCIEN ?': 'REPLACE THE OLDEST?',
  'Replay gardé : il est dans « Mes replays », à l\'accueil': 'Replay kept: find it in “My replays” on the home screen', 'Plus de place sur cet appareil : efface un replay gardé': 'No space left on this device: delete a kept replay', 'Ce navigateur ne laisse pas garder de replay': 'This browser does not allow replays to be kept',
  'Replays effacés': 'Replays deleted', 'Replay effacé': 'Replay deleted', 'Impossible d\'effacer ce replay': 'This replay could not be deleted', 'Ce replay vient d\'une autre version du jeu : il ne peut pas être relu': 'This replay comes from another version of the game: it cannot be played',
  'Le circuit « {t} » n\'existe plus : ce replay ne peut pas être relu': 'The track “{t}” no longer exists: this replay cannot be played', 'Le circuit « {t} » a changé depuis : ce replay ne peut pas être relu': 'The track “{t}” has changed since: this replay cannot be played', 'Ce replay est abîmé : il ne peut pas être relu': 'This replay is damaged: it cannot be played'
});

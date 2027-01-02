'use strict';
/* =====================================================================================================================
   EN LIGNE (2/4) : classements du monde et fantômes en ligne.
   - Contre-la-montre : un tableau par catégorie et circuit (« tt:catégorie:circuit », tous modes mélangés, historique)
     ET un tableau par mode de conduite (« tt:catégorie:circuit:m0|m1|m2 », D43) : m0 sans aide direction/freinage ni gaz
     automatique, m1 aides légères, m2 aides fortes ou gaz automatique. Le mode est celui du départ du contre-la-montre.
     SQL docs/supabase/ovalia-6-classements-mode.sql appliqué par l'auteur le 1er janvier 2027 : les tableaux par mode
     sont ouverts. Le repli reste : si le serveur refuse un tableau (circuit inconnu de la base), le temps est gardé
     sur l'appareil (file Q.k, reproposé à chaque ouverture) et l'écran le dit au lieu de promettre.
     Chaque nouveau record part tout seul,
     avec son fantôme (le code « OVG1. » des fantômes partagés, 15w-modes3.js) ; on peut télécharger celui des 20 premiers.
   - Défis de la semaine : le chrono de la semaine (« wk:semaine:catégorie:circuit ») et le tableau des médailles des trois défis.
   Sans pilote en ligne ou sans réseau, rien ne part ; un record fait hors ligne attend et part à la connexion suivante.
   Un circuit que la base ne connaît pas encore : le temps est gardé (Q.k) et reproposé à chaque ouverture du jeu, au lieu d'être jeté sans rien dire.
   ===================================================================================================================== */
const Boards = {
  cache: new Map(),          // clé → { at, data, err, busy }
  QK: 'ovalia.online.q',     // envois en attente : { b: { tableau: { t, g } }, w: { semaine: { m, tt } } }
  q: null,
  ttKey: (cat, track) => 'tt:' + cat + ':' + track,
  ttModeKey: (cat, track, m) => 'tt:' + cat + ':' + track + ':m' + m,
  /* classe d'aides déclarée : direction + freinage + gaz automatique effectifs (course rapide, sinon Réglages) */
  modeOf() { const q = typeof quickCfg === 'function' ? quickCfg() : {}, o = Save.opt || {}, v = (k) => (q && q[k] >= 0 ? q[k] : o[k] | 0);
    const a = v('assist'), b = v('brakeA'), g = v('autogas');
    return g > 0 || a >= 2 || b >= 2 ? 2 : a > 0 || b > 0 ? 1 : 0; },
  modeLab: (m) => T(['Sans aide', 'Aides légères', 'Aides fortes / gaz auto'][m] || 'Sans aide'),
  wkKey: (w, cat, track) => 'wk:' + w + ':' + cat + ':' + track,
  medKey: (w) => 'med:' + w,
  get(key, Gm) {
    let e = this.cache.get(key);
    if (!e) { e = { at: 0, data: null, err: null, busy: false }; this.cache.set(key, e); }
    if (!e.busy && Online.cfg && Date.now() - e.at > 45000) {
      e.busy = true;
      const s = Online.me ? Online.me.s : null, m = /^med:(\d+)$/.exec(key);
      const p = m ? Online.rpc('ovalia_week_board', { p_week: +m[1], p_limit: 10, p_secret: s }) : Online.rpc('ovalia_board', { p_board: key, p_limit: 10, p_secret: s });
      p.then((d) => { e.data = d; e.err = null; }, (er) => { e.err = er; })
        .finally(() => { e.busy = false; e.at = Date.now(); Gm.boardRefresh(key); });
    }
    return e;
  },
  drop(key) { this.cache.delete(key); },
  /* ---------- envois en attente (gardés sur l'appareil) ---------- */
  loadQ() { if (this.q) return this.q; try { const o = JSON.parse(localStorage.getItem(this.QK) || 'null'); this.q = o && typeof o === 'object' ? { b: o.b || {}, w: o.w || {}, k: o.k || {}, ws: o.ws } : { b: {}, w: {}, k: {} }; } catch (e) { this.q = { b: {}, w: {}, k: {} }; } return this.q; },
  saveQ() { try { localStorage.setItem(this.QK, JSON.stringify(this.q)); } catch (e) { /* plein : tant pis, ce sera pour le prochain record */ } },
  queueTime(board, t, g, quiet) {
    const Q = this.loadQ(), o = Q.b[board]; if (o && o.t <= t) return;
    Q.b[board] = { t, g: g || null, q: quiet ? 1 : 0 };
    const ks = Object.keys(Q.b); if (ks.length > 24) delete Q.b[ks[0]];
    this.saveQ();
  },
  /* C46 v7 · validation des médailles de la semaine avant tout envoi : chaque médaille doit porter sa preuve
     (le résultat qui l'a gagnée, rangée à l'arrivée par 15w-modes3.js) et cette preuve doit correspondre EXACTEMENT
     au défi tiré pour cette semaine (Week.make : catégorie, circuit, kind, need, grille, tours) et recalculer la
     médaille annoncée (m3Medal / ttMedal). Sans preuve — ancienne sauvegarde, file trafiquée, médaille déclarée à la
     main — la médaille reste locale et n'est pas envoyée. Rend { m, tt, proof } nettoyés. */
  validateWeek(w, m, tt, proof) {
    const out = { m: [0, 0, 0], tt: 0, proof: [null, null, null] };
    let list; try { list = Week.make(+w).list; } catch (e) { return out; }
    const mm = Array.isArray(m) ? m : [], pp = Array.isArray(proof) ? proof : [];
    const q0 = pp[0], c0 = list[0];
    if (q0 && q0.kind === 'tt' && q0.cat === c0.cat && q0.track === c0.track && q0.tt > 0 && Math.abs((+tt || 0) - q0.tt) < 0.011) {
      out.tt = Math.round(q0.tt * 100) / 100;
      out.m[0] = Math.min(clamp(mm[0] | 0, 0, 3), ttMedal(out.tt, c0.track, c0.cat));
      if (out.m[0] > 0 || out.tt > 0) out.proof[0] = { m: out.m[0], kind: 'tt', tt: out.tt, cat: c0.cat, track: c0.track };
      if (!out.m[0]) out.proof[0] = out.tt > 0 ? out.proof[0] : null;
    }
    for (const i of [1, 2]) {
      const q = pp[i], c = list[i]; if (!q || !c) continue;
      const need = (c.need || M3_NEED[c.kind] || []).slice(0, 3);
      if (q.kind !== c.kind || q.cat !== c.cat || q.track !== c.track) continue;
      if (!Array.isArray(q.need) || need.some((v, j) => (q.need[j] | 0) !== v)) continue;
      if ((q.grid | 0) !== (c.grid | 0) || (q.laps | 0) !== (c.laps | 0)) continue;
      const calc = m3Medal(c.kind, need, { out: !(q.rank > 0), rank: q.rank | 0, gain: q.gain | 0, passes: q.passes | 0 });
      out.m[i] = Math.min(clamp(mm[i] | 0, 0, 3), calc);
      if (out.m[i] > 0) out.proof[i] = { m: out.m[i], kind: c.kind, need, rank: q.rank | 0, gain: q.gain | 0, passes: q.passes | 0, cat: c.cat, track: c.track, grid: c.grid | 0, laps: c.laps | 0, field: q.field | 0 };
    }
    return out;
  },
  queueWeek(w, m, tt, proof) { const Q = this.loadQ(), v = this.validateWeek(w, m, tt, proof); Q.w[w] = v; for (const k of Object.keys(Q.w)) if (+k < w - 1) delete Q.w[k]; this.saveQ(); return v; },
  /* tableau pas encore ouvert dans la base : le temps attend sur l'appareil */
  keepTime(b, o) { const K = this.loadQ().k; if (!K[b] || o.t < K[b].t) K[b] = o; const ks = Object.keys(K); if (ks.length > 12) delete K[ks[0]]; },
  retried: false,
  busy: false,
  async flush(Gm) {
    if (!Online.ready() || this.busy) return;
    const Q = this.loadQ(); let mute = false;
    if (!this.retried) { this.retried = mute = true; for (const b of Object.keys(Q.k)) if (!Q.b[b] || Q.b[b].t > Q.k[b].t) Q.b[b] = Q.k[b]; }          // une fois par ouverture du jeu
    if (!Object.keys(Q.b).length && !Object.keys(Q.w).length) return;
    this.busy = true;
    try {
      for (const b of Object.keys(Q.b)) {
        const o = Q.b[b];
        try {
          const r = await Online.rpc('ovalia_submit_time', { p_secret: Online.me.s, p_board: b, p_t_ms: Math.round(o.t * 1000), p_ghost: o.g });
          if (Q.b[b] === o) delete Q.b[b];          // (un meilleur temps arrivé pendant l'envoi reste dans la file)
          delete Q.k[b]; this.saveQ(); this.drop(b);
          if (!o.q && r && r.improved && r.rank) Gm.toast(T('Classement du monde : {r} sur {n}', { r: ord(r.rank), n: r.total }), 2600);
        } catch (e) {
          if (e.code === 'net' || e.code === 'rate' || e.code === 'server') throw e;          // on réessaiera plus tard
          if (Q.b[b] === o) delete Q.b[b];          // refusé pour de bon (semaine finie, temps impossible…) : on n'insiste pas
          if (e.code === 'board') { const seen = !!Q.k[b]; this.keepTime(b, o); if (!seen && !mute) Gm.toast(T('Pas encore de classement du monde ici : ton temps est gardé et partira dès l\'ouverture'), 3200); } else delete Q.k[b];
          this.saveQ();
          if (e.code === 'time' || e.code === 'ghost') Gm.toast(Online.say(e), 2600);          // temps impossible ou tour truqué (supabase/ovalia-3-anti-triche.sql)
        }
      }
      for (const w of Object.keys(Q.w)) {
        const o0 = Q.w[w], o = this.validateWeek(+w, o0.m, o0.tt, o0.proof);          /* revalidée à l'envoi : la file locale a pu être trafiquée */
        if (!o.m.some((v) => v > 0) && !o.tt) { if (Q.w[w] === o0) delete Q.w[w]; this.saveQ(); continue; }          /* rien de prouvé : rien ne part */
        try {
          try { await Online.rpc('ovalia_week_submit2', { p_secret: Online.me.s, p_week: +w, p_m: o.m, p_tt_ms: o.tt ? Math.round(o.tt * 1000) : null, p_proof: o.proof }); }
          catch (e2) { if (e2.code !== 'server') throw e2;          /* SQL ovalia-8 pas encore appliqué : l'ancien envoi reçoit les médailles déjà validées ici */
            await Online.rpc('ovalia_week_submit', { p_secret: Online.me.s, p_week: +w, p_m: o.m, p_tt_ms: o.tt ? Math.round(o.tt * 1000) : null }); }
          if (Q.w[w] === o0) delete Q.w[w]; this.saveQ(); this.drop(this.medKey(+w));
        }
        catch (e) { if (e.code === 'net' || e.code === 'rate' || e.code === 'server') throw e; if (Q.w[w] === o0) delete Q.w[w]; this.saveQ(); }
      }
      if (Object.keys(Q.b).length || Object.keys(Q.w).length) this.again = true;          // arrivés pendant l'envoi : un tour de plus
    } catch (e) { this.again = false; /* hors ligne : les envois attendent */ } finally { this.busy = false; Gm.boardRefreshAll(); if (this.again) { this.again = false; setTimeout(() => this.flush(Gm), 50); } }
  }
};

Object.assign(Game, {
  boardModeSel() { return this._boardMode === undefined ? Boards.modeOf() : this._boardMode; },
  /* un tableau (contre-la-montre ou chrono de la semaine) : les 10 premiers, ta place, les fantômes à télécharger */
  boardBox(key, title, modeSel) {          // modeSel : 'all'|0|1|2 pour un tableau contre-la-montre (chips de mode, D43)
    const O = Online; if (!O.cfg) return '';
    const chips = modeSel === undefined ? '' : '<div class="qchips">' + [['all', T('Tous modes')], [0, Boards.modeLab(0)], [1, Boards.modeLab(1)], [2, Boards.modeLab(2)]].map(([v, l]) => '<div class="chip' + (String(modeSel) === String(v) ? ' on' : '') + '" data-q="olmode:' + v + '" role="button">' + l + '</div>').join('') + '</div>';
    const head = '<div class="qh">' + title + (O.me ? '<span class="olref" data-q="olbref:' + key + '" role="button" aria-label="' + T('Actualiser') + '">↻</span>' : '') + '</div>' + chips;
    if (!O.me) return '<div class="qsec olb" data-olb="' + key + '">' + head + '<div class="qnote">' + T('Crée ton pilote en ligne pour entrer au classement du monde et courir contre les fantômes des meilleurs.') + '</div><div class="qchips"><div class="chip" data-q="tab:online" role="button">' + T('Créer mon pilote') + '</div></div></div>';
    const e = Boards.get(key, this), d = e.data, med = key.startsWith('med:');
    let body = '';
    if (!d) body = '<div class="qnote">' + (e.err ? escH(O.say(e.err)) : T('Chargement…')) + '</div>';
    else if (!med && (!d.top || !d.top.length) && (d.open === false || Boards.loadQ().k[key])) body = '<div class="qnote">' + T(modeSel !== undefined && modeSel !== 'all' ? 'Pas encore de classement par mode ici (serveur pas encore à jour) : ton temps est gardé sur ton appareil et partira dès l\'ouverture ; le tableau « Tous modes » le reçoit déjà.' : 'Pas encore de classement du monde sur ce circuit avec cette catégorie. Ton record est gardé sur ton appareil.') + '</div>';
    else if (!d.top || !d.top.length) body = '<div class="qnote">' + (med ? T('Personne n\'a encore de médaille cette semaine. À toi de jouer !') : T('Personne n\'a encore de temps ici. Le premier record sera le tien !')) + '</div>';
    else {
      body = '<div class="oltab">' + d.top.map((x) => {
        const me = med ? (d.me && d.me.r === x.r) : x.p === O.me.id;
        const right = med ? '<span class="m3dots olmd">' + (x.m || [0, 0, 0]).map((v) => '<i class="' + (v ? 'm' + v : '') + '"></i>').join('') + '</span><b>' + (x.s | 0) + '</b>'
          : '<b>' + defiTime(x.t / 1000) + '</b>' + (x.g && !me ? '<span class="chip olgh" data-q="olgh:' + key + '|' + x.p + '" role="button" title="' + T('Courir contre ce fantôme') + '">' + T('Fantôme') + '</span>' : '<span></span>');
        return '<div class="' + (me ? 'me' : '') + '"><em>' + x.r + '</em><span>' + escH(typeof netFilter === 'function' ? netFilter(String(x.n || '')) : x.n) + '</span>' + right + '</div>';
      }).join('') + '</div>';
      body += '<div class="qnote">' + T(med ? 'Médailles validées sur l\'appareil : chaque médaille envoyée porte le résultat qui l\'a gagnée, recalculé avant envoi ; aides et flashbacks libres, affichés localement à côté de tes médailles.' : modeSel === undefined || modeSel === 'all' ? 'Temps déclarés par les appareils des joueurs ; modes de conduite mélangés.' : 'Temps déclarés par les appareils des joueurs, mode « {m} » seulement (aides déclarées au départ).', { m: Boards.modeLab(modeSel) }) + '</div>';          /* C46/D43 v3 */
      body += '<div class="qnote">' + (d.me ? T('Ta place : {r} sur {n}', { r: ord(d.me.r), n: d.total }) + (med ? '' : ' · ' + defiTime(d.me.t / 1000)) : T(med ? '{n} pilote(s) classé(s). Pas encore de médaille pour toi.' : '{n} pilote(s) classé(s). Pas encore de temps pour toi.', { n: d.total })) + '</div>';
    }
    return '<div class="qsec olb" data-olb="' + key + '">' + head + body + '</div>';
  },
  /* un tableau vient d'arriver : on le remplace sur place (sans redessiner l'écran : un code en cours de saisie n'est pas perdu) */
  boardRefresh(key) {
    if (!this.quickOpen) return;
    for (const el of document.querySelectorAll('#qkBody [data-olb]')) if (el.dataset.olb === key) { const t = el.querySelector('.qh'), title = t ? t.firstChild.textContent : ''; el.outerHTML = this.boardBox(key, escH(title), key.startsWith('tt:') ? this.boardModeSel() : undefined); }
  },
  boardRefreshAll() { if (!this.quickOpen) return; for (const el of document.querySelectorAll('#qkBody [data-olb]')) this.boardRefresh(el.dataset.olb); },
  /* nouveau record au contre-la-montre (et au chrono de la semaine) : il part avec son fantôme */
  olRecord(lapTime) {
    const sp = this.special; if (!sp || sp.id !== 'ta' || !sp.gk || !isFinite(lapTime)) return;
    const [cat, track] = sp.gk.split(':'); if (!CAT[cat] || !TRACKS[track] || TRACKS[track].user || TRACKS[track].salle || TRACKS[track].ver) return;          // une salle a son propre mur des records (15zzzk-soiree.js)
    const r = Save.quick.tt[sp.gk], g = r && r.g && r.g.length >= 12 && Math.abs(r.t - lapTime) < 0.02 ? r.g : null;
    const code = g ? GhostShare.encode({ cat, track, t: lapTime, name: Online.me ? Online.me.name : '', g }) : null;
    const t = Math.round(lapTime * 1000) / 1000;
    if (g) { const m = this._ttMode != null ? this._ttMode : Boards.modeOf();
      Boards.queueTime(Boards.ttModeKey(cat, track, m), t, code);          // tableau par mode (D43)
      Boards.queueTime(Boards.ttKey(cat, track), t, code, true); }          // tableau mélangé historique, en silence
    if (sp.week != null) {
      const w = Week.id(), c = Week.make(w).list[0];
      if (c.cat === cat && c.track === track) { const k = Boards.wkKey(w, cat, track), o = Boards.loadQ().b[k]; if (!o || t < o.t) Boards.queueTime(k, t, code); }
    }
    Boards.flush(this);
  },
  /* médailles de la semaine : envoyées quand elles changent */
  olWeek() {
    const W = this.root.meta.week; if (!W || W.w !== Week.id() || !(W.m.some((v) => v > 0) || W.tt > 0)) return;
    const v = Boards.validateWeek(W.w, W.m, W.tt, W.proof);
    if (!v.m.some((x) => x > 0) && !v.tt) return;          /* médailles sans preuve (ancienne sauvegarde) : locales seulement */
    const sig = v.m.join(',') + '|' + (v.tt || 0), Q = Boards.loadQ();
    if (Q.ws === sig + '@' + W.w) return;
    Boards.queueWeek(W.w, W.m, W.tt, W.proof); Q.ws = sig + '@' + W.w; Boards.saveQ(); Boards.flush(this);
  }
});

Online.parts.push({
  act(Gm, k, v) {
    if (k === 'olbref') { Boards.drop(v); Gm.boardRefresh(v); return true; }
    if (k === 'olmode') { Gm._boardMode = v === 'all' ? 'all' : clamp(+v | 0, 0, 2); if (Gm.quickOpen) Gm.renderQuick(); return true; }
    if (k === 'olgh') {
      const i = v.lastIndexOf('|'), board = v.slice(0, i), pid = v.slice(i + 1);
      if (Online.busy) return true;
      Online.busy = 'olgh';
      Online.rpc('ovalia_ghost', { p_board: board, p_player: pid }).then((d) => {
        const r = d && GhostShare.decode(d.g); if (!r) { Gm.toast(T('Fantôme indisponible'), 1800); return; }
        r.name = ghName(d.n || r.name || ''); GhostShare.add(r);
        const q = quickCfg(); q.ghost = 2; if (Gm.qTab === 'tt') { q.cat = r.cat; q.track = r.track; }
        Gm.persist(); Gm.toast(T('Fantôme de {n} prêt ({t}) : lance la course !', { n: r.name || T('Anonyme'), t: defiTime(r.t) }), 2800);
        if (Gm.quickOpen) Gm.renderQuick();
      }, (e) => Gm.toast(Online.say(e), 2200)).finally(() => { Online.busy = ''; });
      return true;
    }
    return false;
  }
});

/* ---------- branchements ---------- */
{
  const G = Game;
  const rq = G.renderQuick;
  G.renderQuick = function () {
    rq.call(this);
    const tab = this.qTab; if (!Online.cfg || (tab !== 'tt' && tab !== 'week')) return;
    const main = document.querySelector('#qkBody .qmain'); if (!main) return;
    let h = '';
    if (tab === 'tt') { const q = quickCfg(); if (TRACKS[q.track] && !TRACKS[q.track].user) h = TRACKS[q.track].salle ? '' : Epoques.has(q.cat) && Epoques.keep(q.cat, q.era) ? '<div class="qsec olb"><div class="qh">' + T('Classement du monde') + '</div><div class="qnote">' + T('Les voitures d\'époque n\'ont pas de classement du monde : ton record reste sur ton appareil.') + '</div></div>'
      : (() => { const ms = this.boardModeSel(); return this.boardBox(ms === 'all' ? Boards.ttKey(q.cat, q.track) : Boards.ttModeKey(q.cat, q.track, ms), T('Classement du monde'), ms); })(); }
    else {
      const W = Week.make(), sel = W.list[clamp(this.wkSel | 0, 0, 2)];
      h = this.boardBox(Boards.medKey(W.w), T('Médailles de la semaine')) + (sel.type === 'tt' ? this.boardBox(Boards.wkKey(W.w, sel.cat, sel.track), T('Chrono de la semaine')) : '');
    }
    if (!h) return;
    const gh = $('ghCode'), sec = gh && gh.closest('.qsec');
    if (sec && sec.parentElement === main) sec.insertAdjacentHTML('beforebegin', h); else main.insertAdjacentHTML('beforeend', h);
    if (Online.me) { this.olWeek(); Boards.flush(this); }
  };
  /* passage de ligne : nouveau record ? */
  const opl = G.onPlayerLap;
  G.onPlayerLap = function (idx, lapTime, rank) {
    const b0 = Ghost.best; opl.call(this, idx, lapTime, rank);
    if (Online.cfg && idx >= 1 && Ghost.best < b0) this.olRecord(lapTime);
    else if (Online.cfg && idx >= 1 && this.special && this.special.id === 'ta' && this.special.week != null && isFinite(lapTime)) {          // chrono de la semaine battu sans battre le record de toujours
      const W = this.root.meta.week, best = W && W.w === Week.id() ? W.tt : 0, k = Boards.wkKey(Week.id(), ...this.special.gk.split(':')), o = Boards.loadQ().b[k];
      if ((!best || lapTime < best) && (!o || lapTime < o.t)) { Boards.queueTime(k, Math.round(lapTime * 1000) / 1000, null); Boards.flush(this); }
    }
  };
  const stt = G.startTT;
  G.startTT = function () { this._ttMode = Boards.modeOf(); return stt.apply(this, arguments); };          // mode figé au départ (D43) : changer les aides en pause ne reclasse pas le tour
  const st = G.settle;
  G.settle = function () { const r = st.apply(this, arguments); try { if (Online.cfg) this.olWeek(); } catch (e) { /* jamais bloquant */ } return r; };
}

Object.assign(I18N.en, {
  'Pas encore de classement du monde ici : ton temps est gardé et partira dès l\'ouverture': 'No world leaderboard here yet: your time is kept and will be sent once it opens',
  'Pas encore de classement du monde sur ce circuit avec cette catégorie. Ton record est gardé sur ton appareil.': 'No world leaderboard yet for this track with this category. Your record is kept on your device.',
  'Les voitures d\'époque n\'ont pas de classement du monde : ton record reste sur ton appareil.': 'Cars from past eras have no world leaderboard: your record stays on your device.',
  'Actualiser': 'Refresh', 'Crée ton pilote en ligne pour entrer au classement du monde et courir contre les fantômes des meilleurs.': 'Create your online driver to enter the world leaderboard and race the ghosts of the best.',
  'Chargement…': 'Loading…', 'Personne n\'a encore de médaille cette semaine. À toi de jouer !': 'Nobody has a medal this week yet. Your turn!',
  'Personne n\'a encore de temps ici. Le premier record sera le tien !': 'Nobody has a time here yet. The first record will be yours!',
  'Courir contre ce fantôme': 'Race this ghost', 'Fantôme': 'Ghost', 'Ta place : {r} sur {n}': 'Your place: {r} of {n}',
  '{n} pilote(s) classé(s). Pas encore de temps pour toi.': '{n} driver(s) ranked. No time for you yet.', '{n} pilote(s) classé(s). Pas encore de médaille pour toi.': '{n} driver(s) ranked. No medal for you yet.',
  'Classement du monde : {r} sur {n}': 'World leaderboard: {r} of {n}', 'Fantôme indisponible': 'Ghost unavailable',
  'Fantôme de {n} prêt ({t}) : lance la course !': 'Ghost of {n} ready ({t}): start the race!',
  'Tous modes': 'All modes', 'Sans aide': 'No assists', 'Aides légères': 'Light assists', 'Aides fortes / gaz auto': 'Strong assists / auto throttle',
  'Temps déclarés par les appareils des joueurs, mode « {m} » seulement (aides déclarées au départ).': 'Times reported by players\' devices, “{m}” mode only (assists declared at the start).',
  'Pas encore de classement par mode ici (serveur pas encore à jour) : ton temps est gardé sur ton appareil et partira dès l\'ouverture ; le tableau « Tous modes » le reçoit déjà.': 'No per-mode leaderboard here yet (server not updated yet): your time is kept on your device and will be sent once it opens; the “All modes” board already receives it.',
  'Classement du monde': 'World leaderboard', 'Médailles de la semaine': 'Medals of the week', 'Chrono de la semaine': 'Time trial of the week'
});

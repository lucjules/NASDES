'use strict';
/* =====================================================================================================================
   EN LIGNE (3/4) : le réseau des courses entre amis.
   Signalisation (qui est dans le salon + relais des messages de connexion WebRTC) : Supabase Realtime, canal public
   « ovalia-room-CODE » (protocole Phoenix écrit à la main, aucune bibliothèque) ; ?net=local : BroadcastChannel du navigateur
   (deux onglets, bancs de test). Le jeu lui-même passe de navigateur à navigateur (WebRTC), EN ÉTOILE autour de l'hôte :
   chaque invité n'est relié qu'à l'hôte, par deux canaux : « ctl » fiable (messages JSON), « st » sans renvoi (positions).
   Même principe que le multijoueur de Trackigami (même auteur), réécrit pour ce jeu, sans rien partager avec lui.
   ===================================================================================================================== */
const NET_LOCAL = /[?&]net=local\b/.test(location.search);
const NET_ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }];
const NET_VER = 17;          // 17 : tremplins dans les salles de kart en mode fun ; 16 : objets du Kart fun, objet tenu, pièces du kart ; 15 : points forts et faibles de chaque voiture, kits et fumées ; 14 : flaques et aquaplaning ; 13 : objets, pouvoirs, sauts et tailles des modes fun ; 11 : nouvelle conduite, deux modes ; 10 : circuit créé par l'hôte envoyé aux invités (D51) ; 9 : dégâts et points de drift envoyés, temps d'arrivée donné par chacun ; 8 : grille en quinconce ; 7 : époques du stock-car, des hypercars et du rallycross ; 6 : époque choisie par l'hôte ; 5 : Kart fun ; 3 : départ à l'heure commune, salons publics annoncés en direct ; 4 : même durée de feux pour tous, chrono calé sur l'heure du départ

class NetEmitter {
  constructor() { this._h = new Map(); }
  on(ev, fn) { (this._h.get(ev) || this._h.set(ev, []).get(ev)).push(fn); return this; }
  emit(ev, ...a) { for (const f of (this._h.get(ev) || []).slice()) { try { f(...a); } catch (e) { console.error(e); } } }
}

/* ---------- présence : une entrée par connexion (comme le client Phoenix), un joueur est là tant qu'il lui en reste une ---------- */
function netMetas(entry) {
  const metas = entry && Array.isArray(entry.metas) ? entry.metas : [];
  return metas.filter((m) => m && typeof m === 'object').map((m) => { const o = Object.assign({}, m); delete o.phx_ref; delete o.phx_ref_prev; return { ref: m.phx_ref != null ? String(m.phx_ref) : null, meta: o }; });
}

/* ---------- Supabase Realtime (Phoenix 1.0.0 : messages JSON { topic, event, payload, ref }) ---------- */
class SupaSignal extends NetEmitter {
  /* observe : regarder la présence d'un canal sans y apparaître (liste des salons publics) */
  constructor(topic, selfId, observe) { super(); this.topic = 'realtime:' + topic; this.selfId = selfId; this.observe = !!observe; this.peers = new Map(); this.pres = new Map(); this.ref = 0; this.ws = null; this.joined = false; this.ended = false; }
  _send(topic, event, payload) { if (!this.ws || this.ws.readyState !== 1) return false; const ref = String(++this.ref); try { this.ws.send(JSON.stringify({ topic, event, payload, ref })); } catch (e) { return false; } return ref; }
  join(meta) {
    this.meta = meta;
    const C = Online.cfg; if (!C) return Promise.reject(new Error('off'));
    const url = C.url.replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(C.key) + '&vsn=1.0.0';
    return new Promise((ok, ko) => {
      let done = false, tm = 0;
      const fail = (why) => { if (done) return; done = true; clearTimeout(tm); this.leave(); ko(new Error(why)); };
      tm = setTimeout(() => fail('timeout'), 9000);
      let ws; try { ws = new WebSocket(url); } catch (e) { fail('network'); return; }
      this.ws = ws;
      ws.onopen = () => { if (!this.ended) this._jref = this._send(this.topic, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: this.selfId }, private: false } }); };
      ws.onmessage = (e) => {
        if (this.ended) return;
        let m; try { m = JSON.parse(e.data); } catch (er) { return; }
        if (!m || typeof m !== 'object') return;
        if (!this.joined && m.topic === this.topic && m.event === 'phx_reply' && m.ref != null && String(m.ref) === this._jref) {
          if (m.payload && m.payload.status === 'ok') {
            this.joined = true; if (!this.observe) this.track(meta);
            this.hb = setInterval(() => this._beat(), 25000);
            setTimeout(() => { if (!done) { done = true; clearTimeout(tm); ok(); } }, 300);          // la liste des présents arrive juste après
          } else fail('refused');
          return;
        }
        this._msg(m);
      };
      ws.onerror = () => { if (!done) fail('network'); else this._lost(); };
      ws.onclose = () => { if (!done) fail('network'); else this._lost(); };
    });
  }
  _msg(m) {
    if (m.topic === 'phoenix') { if (m.event === 'phx_reply' && m.ref != null && String(m.ref) === this._hbRef) { this._hbRef = null; clearTimeout(this._hbWait); } return; }
    if (m.topic !== this.topic) return;
    const p = m.payload || {};
    if (m.event === 'phx_close' || m.event === 'phx_error' || (m.event === 'system' && p.status === 'error')) { this._lost(); return; }
    if (m.event === 'presence_state') this._state(p);
    else if (m.event === 'presence_diff') this._diff(p);
    else if (m.event === 'broadcast' && p.event === 'signal' && p.payload && typeof p.payload === 'object') {
      const s = p.payload; if (s.to === this.selfId && typeof s.from === 'string' && s.from !== this.selfId && s.from.length < 64) this.emit('signal', s.from, s.data);
    } else if (m.event === 'broadcast' && p.event === 'lobby' && p.payload && typeof p.payload === 'object') this.emit('lobby', p.payload);          // salons publics : annonces directes (plus rapides que la présence)
  }
  _state(st) {
    const prev = this.pres; this.pres = new Map();
    for (const k of Object.keys(st && typeof st === 'object' ? st : {}).slice(0, 200)) { const l = netMetas(st[k]); if (l.length) this.pres.set(k, l); }
    for (const k of prev.keys()) if (!this.pres.has(k)) this._set(k, null);
    for (const [k, l] of this.pres) this._set(k, l);
  }
  _diff(d) {
    const J = d && d.joins && typeof d.joins === 'object' ? d.joins : {}, Lv = d && d.leaves && typeof d.leaves === 'object' ? d.leaves : {};
    for (const k of Object.keys(J)) { const add = netMetas(J[k]); if (!add.length) continue; const refs = new Set(add.map((e) => e.ref)), l = (this.pres.get(k) || []).filter((e) => !refs.has(e.ref)).concat(add); this.pres.set(k, l); this._set(k, l); }
    for (const k of Object.keys(Lv)) {
      const before = this.pres.get(k); if (!before) continue;
      const gone = netMetas(Lv[k]), after = gone.some((e) => e.ref == null) ? [] : before.filter((e) => !gone.some((g) => g.ref === e.ref));
      if (after.length === before.length) continue;
      if (after.length) this.pres.set(k, after); else this.pres.delete(k);
      this._set(k, after.length ? after : null);
    }
  }
  _set(k, l) {
    if (k === this.selfId) return;
    const had = this.peers.has(k);
    if (!l) { if (had) { this.peers.delete(k); this.emit('leave', k); } return; }
    const meta = l[l.length - 1].meta, old = this.peers.get(k); this.peers.set(k, meta);
    if (!had) this.emit('join', k, meta); else if (JSON.stringify(old) !== JSON.stringify(meta)) this.emit('meta', k, meta);
  }
  _beat() {
    if (this.ended) return;
    if (this._hbRef) { this._lost(); return; }          // le battement précédent est resté sans réponse : connexion morte
    const r = this._send('phoenix', 'heartbeat', {}); if (!r) { this._lost(); return; }
    this._hbRef = r; clearTimeout(this._hbWait); this._hbWait = setTimeout(() => { if (this._hbRef === r) this._lost(); }, 12000);
  }
  track(meta) { this.meta = meta; if (!this.observe) this._send(this.topic, 'presence', { type: 'presence', event: 'track', payload: meta }); }
  send(to, data) { return this._send(this.topic, 'broadcast', { type: 'broadcast', event: 'signal', payload: { from: this.selfId, to, data } }); }
  bcast(payload) { return this._send(this.topic, 'broadcast', { type: 'broadcast', event: 'lobby', payload }); }          // à tous ceux qui écoutent le canal
  _stop() { clearInterval(this.hb); clearTimeout(this._hbWait); this.hb = this._hbWait = null; this._hbRef = null; }
  leave() {
    if (this.ended) return; this.ended = true; this._stop();
    if (this.joined) this._send(this.topic, 'phx_leave', {});
    const ws = this.ws; if (ws) { ws.onclose = ws.onerror = ws.onmessage = null; try { ws.close(); } catch (e) { /* déjà fermé */ } }
  }
  _lost() { if (this.ended) return; this.leave(); this.emit('closed', 'lost'); }
}

/* ---------- signalisation locale (deux onglets du même navigateur : ?net=local, bancs de test) ---------- */
class LocalSignal extends NetEmitter {
  constructor(topic, selfId, observe) { super(); this.selfId = selfId; this.observe = !!observe; this.peers = new Map(); this.ended = false; this.bc = new BroadcastChannel(topic); this.bc.onmessage = (e) => this._msg(e.data); }
  _post(m) { if (this.ended) return false; try { this.bc.postMessage(m); return true; } catch (e) { return false; } }
  async join(meta) { this.meta = meta; this._post({ k: 'hello', id: this.selfId, meta, obs: this.observe }); await new Promise((r) => setTimeout(r, 300)); }
  _msg(m) {
    if (this.ended || !m || m.id === this.selfId) return;
    if (m.k === 'hello') { if (!m.obs) this._set(m.id, m.meta); if (!this.observe) this._post({ k: 'here', id: this.selfId, to: m.id, meta: this.meta }); }
    else if (m.k === 'here' && m.to === this.selfId) this._set(m.id, m.meta);
    else if (m.k === 'meta') this._set(m.id, m.meta);
    else if (m.k === 'bye') { if (this.peers.delete(m.id)) this.emit('leave', m.id); }
    else if (m.k === 'signal' && m.to === this.selfId) this.emit('signal', m.id, m.data);
    else if (m.k === 'bc' && m.p && typeof m.p === 'object') this.emit('lobby', m.p);
  }
  _set(id, meta) { const had = this.peers.has(id); this.peers.set(id, meta); this.emit(had ? 'meta' : 'join', id, meta); }
  track(meta) { this.meta = meta; if (!this.observe) this._post({ k: 'meta', id: this.selfId, meta }); }
  send(to, data) { return this._post({ k: 'signal', id: this.selfId, to, data }); }
  bcast(p) { return this._post({ k: 'bc', id: this.selfId, p }); }
  leave() { if (this.ended) return; if (!this.observe) this._post({ k: 'bye', id: this.selfId }); this.ended = true; try { this.bc.close(); } catch (e) { /* déjà fermé */ } }
  /* essai : coupure brutale (les autres le voient partir, lui perd la signalisation) */
  cut() { this._post({ k: 'bye', id: this.selfId }); this.ended = true; try { this.bc.close(); } catch (e) { /* */ } this.emit('closed', 'cut'); }
}
const netSignal = (topic, selfId, observe) => (NET_LOCAL ? new LocalSignal(topic, selfId, observe) : new SupaSignal(topic, selfId, observe));

/* ---------- une liaison WebRTC avec un autre joueur (l'hôte fait l'offre) ---------- */
const sdpOk = (d) => d && typeof d === 'object' && (d.type === 'offer' || d.type === 'answer') && typeof d.sdp === 'string' && d.sdp.length < 30000;
const iceOk = (c) => c && typeof c === 'object' && typeof c.candidate === 'string' && c.candidate.length < 1200;
class NetPeer extends NetEmitter {
  constructor(sig, remote, initiator) {
    super(); this.sig = sig; this.id = remote; this.open = false; this.closed = false; this.pend = [];
    const pc = this.pc = new RTCPeerConnection({ iceServers: NET_ICE });
    this.ctl = pc.createDataChannel('ctl', { negotiated: true, id: 0, ordered: true });
    this.st = pc.createDataChannel('st', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
    this.st.binaryType = 'arraybuffer';
    this.ctl.onopen = this.st.onopen = () => this._check();
    this.ctl.onmessage = (e) => { if (typeof e.data !== 'string' || e.data.length > 200000) return; let m; try { m = JSON.parse(e.data); } catch (er) { return; } if (m && typeof m === 'object') this.emit('msg', m); };
    this.st.onmessage = (e) => { if (e.data instanceof ArrayBuffer) this.emit('state', e.data); };
    this.ctl.onclose = () => this.close('closed');
    pc.onicecandidate = (e) => { if (e.candidate) this.sig.send(remote, { k: 'ice', c: e.candidate.toJSON ? e.candidate.toJSON() : { candidate: e.candidate.candidate, sdpMid: e.candidate.sdpMid, sdpMLineIndex: e.candidate.sdpMLineIndex } }); };
    pc.onconnectionstatechange = () => {
      const s = pc.connectionState;
      if (s === 'failed' || s === 'closed') this.close(s);
      else if (s === 'disconnected') { clearTimeout(this._dt); this._dt = setTimeout(() => { if (pc.connectionState !== 'connected') this.close('lost'); }, 8000); }
    };
    this._tmo = setTimeout(() => { if (!this.open) this.close('timeout'); }, 20000);
    if (initiator) this._offer();
  }
  async _offer() {
    try { const o = await this.pc.createOffer(); await this.pc.setLocalDescription(o); this.sig.send(this.id, { k: 'sdp', d: { type: o.type, sdp: o.sdp } }); } catch (e) { this.close('sdp'); }
  }
  async signal(d) {
    if (this.closed || !d || typeof d !== 'object') return;
    try {
      if (d.k === 'sdp' && sdpOk(d.d)) {
        await this.pc.setRemoteDescription(d.d);
        for (const c of this.pend.splice(0)) await this.pc.addIceCandidate(c).catch(() => {});
        if (d.d.type === 'offer') { const a = await this.pc.createAnswer(); await this.pc.setLocalDescription(a); this.sig.send(this.id, { k: 'sdp', d: { type: a.type, sdp: a.sdp } }); }
      } else if (d.k === 'ice' && iceOk(d.c)) {
        if (!this.pc.remoteDescription) { if (this.pend.length < 60) this.pend.push(d.c); } else await this.pc.addIceCandidate(d.c).catch(() => {});
      }
    } catch (e) { this.close('sdp'); }
  }
  _check() { if (!this.open && this.ctl.readyState === 'open' && this.st.readyState === 'open') { this.open = true; clearTimeout(this._tmo); this.emit('open'); } }
  send(m) { if (this.closed || this.ctl.readyState !== 'open') return false; try { this.ctl.send(JSON.stringify(m)); return true; } catch (e) { return false; } }
  sendState(buf) { if (this.closed || this.st.readyState !== 'open' || this.st.bufferedAmount > 65536) return false; try { this.st.send(buf); return true; } catch (e) { return false; } }
  close(why) {
    if (this.closed) return; this.closed = true; clearTimeout(this._tmo); clearTimeout(this._dt);
    for (const c of [this.ctl, this.st]) { try { c.onclose = null; c.close(); } catch (e) { /* */ } }
    try { this.pc.close(); } catch (e) { /* */ }
    this.emit('close', why || 'closed');
  }
}

/* ---------- positions : 32 octets par voiture ----------
   en-tête : type (1 = hôte → invités, 2 = invité → hôte), n, heure de l'envoyeur (f64, secondes) ;
   voiture : n° global, x, z (f32), cap (u16), vx, vz (×100, i16), lacet (×1000, i16), volant (×127, i8), gaz, frein (u8), drapeaux (u8), tour (u16), dégâts (u8), points de drift (u32),
   mode fun (Fun.bits, u8), hauteur du saut (× 20, u8), ballons restants (u8), objet tenu (rang dans FUN_ITEMS + 1, u8) */
const NetCodec = {
  SZ: 32,
  F_OUT: 1, F_GONE: 2, F_FIN: 4, F_PIT: 8, F_HOLD: 16, F_LEFT: 32, F_RIGHT: 64, F_TURBO: 128,          // les trois derniers : dérapage et turbo des modes fun
  encode(type, list, t) {
    const n = Math.min(list.length, 64), buf = new ArrayBuffer(10 + n * this.SZ), v = new DataView(buf);
    v.setUint8(0, type); v.setUint8(1, n); v.setFloat64(2, t, true);
    let o = 10;
    for (let i = 0; i < n; i++) {
      const c = list[i].c, g = list[i].g, TAU = Math.PI * 2, th = ((c.th % TAU) + TAU) % TAU;
      v.setUint8(o, g); v.setFloat32(o + 1, c.x, true); v.setFloat32(o + 5, c.z, true); v.setUint16(o + 9, Math.round(th / TAU * 65535), true);
      v.setInt16(o + 11, clamp(Math.round(c.vx * 100), -32767, 32767), true); v.setInt16(o + 13, clamp(Math.round(c.vz * 100), -32767, 32767), true); v.setInt16(o + 15, clamp(Math.round((c.w || 0) * 1000), -32767, 32767), true);
      v.setInt8(o + 17, clamp(Math.round((c.steer || 0) * 127), -127, 127)); v.setUint8(o + 18, clamp(Math.round((c.thr || 0) * 255), 0, 255)); v.setUint8(o + 19, clamp(Math.round((c.brk || 0) * 255), 0, 255));
      v.setUint8(o + 20, (c.out || c.derbyOut ? 1 : 0) | (c.gone ? 2 : 0) | (c.finished ? 4 : 0) | (c.pit ? 8 : 0) | (c.hold ? 16 : 0) | (c.fvs > 0 ? 32 : c.fvs < 0 ? 64 : 0) | (c.fbT > 0 ? 128 : 0));
      v.setUint16(o + 21, clamp(c.lapNo | 0, 0, 65535), true);
      v.setUint8(o + 23, clamp(Math.round(c.dmg || 0), 0, 255)); v.setUint32(o + 24, clamp(Math.round((c === Game.player ? DriftScore.pts : c.driftPts) || 0), 0, 1e7), true);
      if (c.fun) { v.setUint8(o + 28, Fun.bits(c)); v.setUint8(o + 29, clamp(Math.round(c.fh * 20), 0, 255)); v.setUint8(o + 30, clamp(c.fbl | 0, 0, 255)); v.setUint8(o + 31, c.fit ? Object.keys(FUN_ITEMS).indexOf(c.fit) + 1 : 0); }
      o += this.SZ;
    }
    return buf;
  },
  decode(buf) {
    if (!(buf instanceof ArrayBuffer) || buf.byteLength < 10) return null;
    const v = new DataView(buf), type = v.getUint8(0), n = v.getUint8(1); if (buf.byteLength < 10 + n * this.SZ || n > 64) return null;
    const t = v.getFloat64(2, true), cars = []; let o = 10;
    for (let i = 0; i < n; i++) {
      const x = v.getFloat32(o + 1, true), z = v.getFloat32(o + 5, true);
      if (isFinite(x) && isFinite(z) && Math.abs(x) < 1e5 && Math.abs(z) < 1e5)
        cars.push({ g: v.getUint8(o), x, z, th: v.getUint16(o + 9, true) / 65535 * Math.PI * 2, vx: v.getInt16(o + 11, true) / 100, vz: v.getInt16(o + 13, true) / 100, w: v.getInt16(o + 15, true) / 1000,
          steer: v.getInt8(o + 17) / 127, thr: v.getUint8(o + 18) / 255, brk: v.getUint8(o + 19) / 255, f: v.getUint8(o + 20), lap: v.getUint16(o + 21, true), dmg: v.getUint8(o + 23), pts: v.getUint32(o + 24, true), fx: v.getUint8(o + 28), fh: v.getUint8(o + 29) / 20, bl: v.getUint8(o + 30), it: v.getUint8(o + 31) });
      o += this.SZ;
    }
    return isFinite(t) ? { type, t, cars } : null;
  }
};

/* ---------- tampon d'une voiture distante : on affiche le passé proche (100 ms), interpolé ; au-delà de la dernière position, prolongée 0,3 s au plus ---------- */
class NetTrack {
  constructor() { this.buf = []; this.off = null; this.lastRecv = 0; }
  push(t, s, now) {
    const d = now - t; if (this.off == null || d < this.off) this.off = d; else this.off += (d - this.off) * 0.002;          // décalage d'horloge : le plus petit vu, qui remonte doucement
    const B = this.buf; if (B.length && t <= B[B.length - 1].t) return;          // arrivé dans le désordre : ignoré
    s.t = t; B.push(s); if (B.length > 30) B.shift(); this.lastRecv = now;
  }
  at(now, delay, out) {
    const B = this.buf; if (!B.length) return null;
    const rt = now - this.off - delay;
    let i = B.length - 1; while (i > 0 && B[i - 1].t > rt) i--;
    const b = B[i], a = i > 0 ? B[i - 1] : null;
    if (a && rt <= b.t) {
      const k = clamp((rt - a.t) / Math.max(1e-4, b.t - a.t), 0, 1);
      let dth = b.th - a.th; if (dth > Math.PI) dth -= Math.PI * 2; else if (dth < -Math.PI) dth += Math.PI * 2;
      out.x = a.x + (b.x - a.x) * k; out.z = a.z + (b.z - a.z) * k; out.th = a.th + dth * k; out.vx = a.vx + (b.vx - a.vx) * k; out.vz = a.vz + (b.vz - a.vz) * k; out.w = a.w + (b.w - a.w) * k;
      out.steer = b.steer; out.thr = b.thr; out.brk = b.brk; out.f = b.f; out.lap = b.lap; out.dmg = b.dmg; out.pts = b.pts; out.fx = b.fx; out.fh = b.fh; out.bl = b.bl;
    } else {
      const e = clamp(rt - b.t, 0, 0.3);          // plus de nouvelles : on prolonge la trajectoire un court instant, puis la voiture attend
      out.x = b.x + b.vx * e; out.z = b.z + b.vz * e; out.th = b.th + b.w * e; out.vx = b.vx; out.vz = b.vz; out.w = b.w; out.steer = b.steer; out.thr = b.thr; out.brk = b.brk; out.f = b.f; out.lap = b.lap; out.dmg = b.dmg; out.pts = b.pts; out.fx = b.fx; out.fh = b.fh; out.bl = b.bl;
    }
    return out;
  }
}

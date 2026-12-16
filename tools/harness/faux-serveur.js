'use strict';
/* Faux serveur « en ligne » des bancs de test (aucune dépendance). Le jeu s'y branche avec ?online=local :
     /sb/rest/v1/rpc/<fonction>      base en mémoire, mêmes règles que supabase/ovalia-1-en-ligne.sql (sans les limites de débit) ;
     /sb/realtime/v1/websocket       Realtime minimal : protocole Phoenix 1.0.0 en JSON (jonction, présence avec phx_ref, diffusion, battements) ;
     /sb/__reset, /sb/__db           remise à zéro et lecture de la base (pour les vérifications des bancs).
   C'est une MODÉLISATION : elle suit ce que le jeu attend ; l'essai sur le vrai serveur reste à faire (supabase/EN-LIGNE.md). */
const fs = require('fs'), path = require('path'), crypto = require('crypto');

/* ---------- base en mémoire ---------- */
const REFS = new Map();
{
  const sql = fs.readFileSync(path.join(__dirname, '..', '..', 'supabase', 'ovalia-1-en-ligne.sql'), 'utf8'), re = /\('([a-z0-9_]+:[a-z0-9_]+)',(\d+)\)/g;
  let m; while ((m = re.exec(sql))) REFS.set(m[1], +m[2]);
}
let db;
function reset() { db = { players: new Map(), bySecret: new Map(), names: new Map(), times: new Map(), weeks: new Map(), saves: new Map(), calls: [] }; }
reset();
class Raise extends Error {}
const raise = (c) => { throw new Raise('ovalia:' + c); };
const isoWeek = (d) => {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())), day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return t.getUTCFullYear() * 100 + Math.ceil(((t - y0) / 864e5 + 1) / 7);
};
const weekOk = (w) => { const n = Date.now(); return [isoWeek(new Date(n)), isoWeek(new Date(n - 7 * 864e5)), isoWeek(new Date(n + 7 * 864e5))].includes(w); };
const hashOk = (s) => { if (typeof s !== 'string' || !/^[A-Z2-7]{26}$/.test(s)) raise('secret'); return s; };
const who = (s) => { hashOk(s); const id = db.bySecret.get(s); if (!id) raise('unknown'); return id; };
const nameOk = (n) => { const s = String(n == null ? '' : n).replace(/\s+/g, ' ').trim(); if (!/^[0-9A-Za-zÀ-ÖØ-öø-ÿ][0-9A-Za-zÀ-ÖØ-öø-ÿ ._'-]{1,19}$/.test(s)) raise('name'); return s; };
const sortedTimes = (b) => [...(db.times.get(b) || new Map()).entries()].map(([p, o]) => ({ p, ...o })).sort((a, c) => a.t - c.t || a.at - c.at);
const rankOf = (b, pid) => { const i = sortedTimes(b).findIndex((o) => o.p === pid); return i < 0 ? null : i + 1; };
const weekRows = (w) => [...(db.weeks.get(w) || new Map()).entries()].map(([p, o]) => ({ p, ...o })).sort((a, c) => c.score - a.score || (a.tt == null ? 2147483647 : a.tt) - (c.tt == null ? 2147483647 : c.tt) || a.at - c.at);
let clock = 0; const now = () => Math.max(++clock, Date.now() * 1000 + (clock % 1000));
const iso = (us) => new Date(Math.floor(us / 1000)).toISOString();

const RPC = {
  ovalia_week_now: () => isoWeek(new Date()),
  ovalia_register({ p_secret, p_name }) {
    const s = hashOk(p_secret), n = nameOk(p_name), lo = n.toLowerCase(); let id = db.bySecret.get(s);
    const owner = db.names.get(lo); if (owner && owner !== id) raise('name-taken');
    if (!id) { id = crypto.randomUUID(); db.players.set(id, { id, name: n }); db.bySecret.set(s, id); }
    else { const old = db.players.get(id); db.names.delete(old.name.toLowerCase()); old.name = n; }
    db.names.set(lo, id); return { id, name: n };
  },
  ovalia_me({ p_secret }) {
    const id = who(p_secret), p = db.players.get(id), sv = db.saves.get(id);
    return { id, name: p.name, save: sv ? { rev: sv.rev, at: iso(sv.at), label: sv.label } : null };
  },
  ovalia_forget({ p_secret }) {
    const id = who(p_secret), p = db.players.get(id);
    db.players.delete(id); db.bySecret.delete(p_secret); db.names.delete(p.name.toLowerCase()); db.saves.delete(id);
    for (const m of db.times.values()) m.delete(id); for (const m of db.weeks.values()) m.delete(id);
    return true;
  },
  ovalia_submit_time({ p_secret, p_board, p_t_ms, p_ghost }) {
    const pid = who(p_secret), m = /^(?:tt|wk:([0-9]{6})):([a-z0-9_]{1,24}):([a-z0-9_]{1,24})$/.exec(p_board || '');
    if (!m) raise('board'); if (m[1] && !weekOk(+m[1])) raise('week');
    const ref = REFS.get(m[2] + ':' + m[3]); if (!ref) raise('board');
    if (!Number.isInteger(p_t_ms) || p_t_ms < Math.max(5000, Math.round(ref * 0.55)) || p_t_ms > 900000) raise('time');
    let g = p_ghost == null ? null : String(p_ghost); if (g && (g.length > 40000 || !/^OVG1\.[A-Za-z0-9_-]+$/.test(g))) g = null;
    if (!db.times.has(p_board)) db.times.set(p_board, new Map());
    const T = db.times.get(p_board), old = T.get(pid), better = !old || p_t_ms < old.t;
    if (better) { T.set(pid, { t: p_t_ms, ghost: g, at: now() }); sortedTimes(p_board).forEach((o, i) => { if (i >= 20 && o.ghost) T.get(o.p).ghost = null; }); }
    return { best: Math.min(old ? old.t : p_t_ms, p_t_ms), improved: better, rank: rankOf(p_board, pid), total: T.size };
  },
  ovalia_board({ p_board, p_limit, p_secret }) {
    if (!p_board || p_board.length > 64) raise('board');
    const L = sortedTimes(p_board), lim = Math.max(1, Math.min(p_limit == null ? 20 : p_limit, 50));
    let me = null; if (p_secret) { const pid = db.bySecret.get(p_secret); if (pid) { const r = rankOf(p_board, pid); if (r) me = { r, t: L[r - 1].t }; } }
    return { top: L.slice(0, lim).map((o, i) => ({ r: i + 1, p: o.p, n: db.players.get(o.p).name, t: o.t, g: !!o.ghost })), me, total: L.length };
  },
  ovalia_ghost({ p_board, p_player }) {
    const o = (db.times.get(p_board) || new Map()).get(p_player); if (!o || !o.ghost) return null;
    return { n: db.players.get(p_player).name, t: o.t, g: o.ghost };
  },
  ovalia_week_board({ p_week, p_limit, p_secret }) {
    const L = weekRows(p_week), lim = Math.max(0, Math.min(p_limit == null ? 20 : p_limit, 50));
    let me = null; if (p_secret) { const pid = db.bySecret.get(p_secret); const i = L.findIndex((o) => o.p === pid); if (i >= 0) me = { r: i + 1, s: L[i].score, m: L[i].m, t: L[i].tt }; }
    return { top: L.slice(0, lim).map((o, i) => ({ r: i + 1, n: db.players.get(o.p).name, s: o.score, m: o.m, t: o.tt })), me, total: L.length };
  },
  ovalia_week_submit({ p_secret, p_week, p_m, p_tt_ms }) {
    const pid = who(p_secret); if (!weekOk(p_week)) raise('week');
    if (!Array.isArray(p_m) || p_m.length !== 3 || p_m.some((v) => !Number.isInteger(v) || v < 0 || v > 3)) raise('medals');
    let tt = p_tt_ms == null ? null : p_tt_ms; if (tt != null && (tt < 5000 || tt > 900000)) tt = null;
    if (!db.weeks.has(p_week)) db.weeks.set(p_week, new Map());
    const W = db.weeks.get(p_week), o = W.get(pid);
    const m = o ? o.m.map((v, i) => Math.max(v, p_m[i])) : p_m.slice();
    if (o) tt = o.tt == null ? tt : tt == null ? o.tt : Math.min(o.tt, tt);
    const score = m[0] + m[1] + m[2];
    W.set(pid, { m, score, tt, at: o && o.score === score && o.tt === tt ? o.at : now() });
    return RPC.ovalia_week_board({ p_week, p_limit: 0, p_secret });
  },
  ovalia_save_put({ p_secret, p_data, p_rev, p_label }) {
    const pid = who(p_secret); if (typeof p_data !== 'string' || p_data.length < 10 || p_data.length > 1500000) raise('size');
    const o = db.saves.get(pid), lab = String(p_label == null ? '' : p_label).slice(0, 120);
    if (!o) { db.saves.set(pid, { data: p_data, rev: 1, label: lab, at: now() }); return { rev: 1, at: iso(db.saves.get(pid).at) }; }
    if (p_rev !== o.rev && p_rev !== -1) return { conflict: true, rev: o.rev, at: iso(o.at), label: o.label };
    Object.assign(o, { data: p_data, rev: o.rev + 1, label: lab, at: now() }); return { rev: o.rev, at: iso(o.at) };
  },
  ovalia_save_get({ p_secret }) { const pid = who(p_secret), o = db.saves.get(pid); return o ? { data: o.data, rev: o.rev, at: iso(o.at), label: o.label } : null; }
};

function rest(req, res, fn) {
  let body = '';
  req.on('data', (c) => { body += c; if (body.length > 3e6) req.destroy(); });
  req.on('end', () => {
    const send = (st, o) => { res.writeHead(st, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(o === undefined ? '' : JSON.stringify(o)); };
    if (req.headers.apikey !== 'test') return send(401, { message: 'Invalid API key' });
    const f = RPC[fn]; if (!f) return send(404, { code: 'PGRST202', message: 'Could not find the function public.' + fn });
    let a = {}; try { a = body ? JSON.parse(body) : {}; } catch (e) { return send(400, { message: 'bad json' }); }
    db.calls.push(fn);
    if (module.exports.down) return send(503, { message: 'service unavailable' });
    try { send(200, f(a)); } catch (e) { if (e instanceof Raise) send(400, { code: 'P0001', message: e.message, details: null, hint: null }); else { console.error(e); send(500, { message: 'internal' }); } }
  });
}

/* ---------- Realtime minimal (WebSocket écrit à la main) ---------- */
const topics = new Map();          // topic → Map(conn → { key, meta, ref })
let refN = 0;
function wsSend(c, o) { if (c.closed) return; const p = Buffer.from(JSON.stringify(o)); let h; if (p.length < 126) h = Buffer.from([0x81, p.length]); else if (p.length < 65536) { h = Buffer.alloc(4); h[0] = 0x81; h[1] = 126; h.writeUInt16BE(p.length, 2); } else { h = Buffer.alloc(10); h[0] = 0x81; h[1] = 127; h.writeBigUInt64BE(BigInt(p.length), 2); } try { c.sock.write(Buffer.concat([h, p])); } catch (e) { /* fermé */ } }
function presenceOf(topic) { const o = {}; for (const [, e] of topics.get(topic) || []) if (e.meta) (o[e.key] = o[e.key] || { metas: [] }).metas.push({ ...e.meta, phx_ref: e.ref }); return o; }
function toOthers(topic, from, msg) { for (const [c] of topics.get(topic) || []) if (c !== from) wsSend(c, msg); }
function toAll(topic, msg) { for (const [c] of topics.get(topic) || []) wsSend(c, msg); }
function leaveTopic(c, topic) {
  const T = topics.get(topic); if (!T || !T.has(c)) return; const e = T.get(c); T.delete(c);
  if (e.meta) toAll(topic, { topic, event: 'presence_diff', payload: { joins: {}, leaves: { [e.key]: { metas: [{ ...e.meta, phx_ref: e.ref }] } } }, ref: null });
  if (!T.size) topics.delete(topic);
}
function onMsg(c, m) {
  const { topic, event, payload, ref } = m;
  if (topic === 'phoenix' && event === 'heartbeat') { if (!c.mute) wsSend(c, { topic: 'phoenix', event: 'phx_reply', payload: { status: 'ok', response: {} }, ref }); return; }
  if (event === 'phx_join') {
    const key = (payload && payload.config && payload.config.presence && payload.config.presence.key) || ('anon-' + (++refN));
    if (!topics.has(topic)) topics.set(topic, new Map());
    topics.get(topic).set(c, { key, meta: null, ref: null }); c.topics.add(topic);
    wsSend(c, { topic, event: 'phx_reply', payload: { status: 'ok', response: {} }, ref });
    setTimeout(() => wsSend(c, { topic, event: 'presence_state', payload: presenceOf(topic), ref: null }), 20);
    return;
  }
  const T = topics.get(topic); if (!T || !T.has(c)) return;
  if (event === 'phx_leave') { leaveTopic(c, topic); c.topics.delete(topic); wsSend(c, { topic, event: 'phx_reply', payload: { status: 'ok', response: {} }, ref }); return; }
  if (event === 'presence' && payload && payload.event === 'track') {
    const e = T.get(c), old = e.meta ? { ...e.meta, phx_ref: e.ref } : null; e.meta = payload.payload || {}; e.ref = 'r' + (++refN);
    toAll(topic, { topic, event: 'presence_diff', payload: { joins: { [e.key]: { metas: [{ ...e.meta, phx_ref: e.ref, ...(old ? { phx_ref_prev: old.phx_ref } : {}) }] } }, leaves: old ? { [e.key]: { metas: [old] } } : {} }, ref: null });
    return;
  }
  if (event === 'broadcast') { toOthers(topic, c, { topic, event: 'broadcast', payload, ref: null }); return; }
}
function upgrade(req, sock) {
  if (!req.url.startsWith('/sb/realtime/v1/websocket')) { sock.destroy(); return; }
  const key = req.headers['sec-websocket-key'], acc = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acc + '\r\n\r\n');
  const c = { sock, topics: new Set(), closed: false, mute: false }; conns.add(c);
  let buf = Buffer.alloc(0);
  const close = () => { if (c.closed) return; c.closed = true; conns.delete(c); for (const t of c.topics) leaveTopic(c, t); try { sock.destroy(); } catch (e) { /* déjà */ } };
  sock.on('data', (d) => {
    buf = Buffer.concat([buf, d]);
    for (;;) {
      if (buf.length < 2) return;
      const op = buf[0] & 15, masked = buf[1] & 128; let len = buf[1] & 127, off = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; } else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      const mk = masked ? buf.slice(off, off + 4) : null; if (masked) off += 4;
      if (buf.length < off + len) return;
      const p = Buffer.from(buf.slice(off, off + len)); if (mk) for (let i = 0; i < p.length; i++) p[i] ^= mk[i & 3];
      buf = buf.slice(off + len);
      if (op === 8) { close(); return; }
      if (op === 9) { try { sock.write(Buffer.concat([Buffer.from([0x8a, p.length]), p])); } catch (e) { /* */ } continue; }
      if (op === 1) { let m; try { m = JSON.parse(p.toString('utf8')); } catch (e) { continue; } onMsg(c, m); }
    }
  });
  sock.on('close', close); sock.on('error', close);
}
const conns = new Set();

const hook = {
  request(req, res) {
    if (!req.url.startsWith('/sb/')) return false;
    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return true; }
    if (req.url === '/sb/__reset') { reset(); module.exports.down = false; res.writeHead(200); res.end('ok'); return true; }
    if (req.url === '/sb/__db') {
      const o = { players: [...db.players.values()], times: Object.fromEntries([...db.times].map(([b, m]) => [b, [...m].map(([p, x]) => ({ p, t: x.t, g: !!x.ghost }))])), weeks: Object.fromEntries([...db.weeks].map(([w, m]) => [w, [...m.values()]])), saves: [...db.saves].map(([p, s]) => ({ p, rev: s.rev, len: s.data.length, label: s.label })), calls: db.calls, topics: [...topics].map(([t, m]) => [t, [...m.values()].map((e) => e.key)]) };
      res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); return true;
    }
    const m = /^\/sb\/rest\/v1\/rpc\/([a-z_]+)$/.exec(req.url.split('?')[0]);
    if (m && req.method === 'POST') { rest(req, res, m[1]); return true; }
    res.writeHead(404); res.end(); return true;
  },
  upgrade
};
/* pannes pour les bancs : couper la connexion Realtime de tout le monde, ou ne plus répondre aux battements */
function cutAll() { for (const c of [...conns]) { try { c.sock.destroy(); } catch (e) { /* */ } } }
module.exports = { hook, reset, get db() { return db; }, cutAll, down: false, isoWeek };

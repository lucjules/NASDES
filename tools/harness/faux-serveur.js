'use strict';
/* Faux serveur « en ligne » des bancs de test (aucune dépendance). Le jeu s'y branche avec ?online=local :
     /sb/rest/v1/rpc/<fonction>      base en mémoire, mêmes règles que supabase/ovalia-1..4 et docs/supabase/ovalia-5/6
                                     (appliqués par l'auteur le 1er janvier 2027 : modération, classements par mode ;
                                     ovalia-7 rapports de bug NON appliqué : ses fonctions restent absentes ici aussi,
                                     pour exercer le repli client) ; sans les limites de débit sauf plafond signalements ;
     /sb/realtime/v1/websocket       Realtime minimal : protocole Phoenix 1.0.0 en JSON (jonction, présence avec phx_ref, diffusion, battements) ;
     /sb/__reset, /sb/__db           remise à zéro et lecture de la base (pour les vérifications des bancs).
     /sb/__lag?pres=ms               présence du canal des salons publics retardée (Realtime lent), 0 pour revenir à la normale.
   C'est une MODÉLISATION : elle suit ce que le jeu attend ; l'essai sur le vrai serveur reste à faire (supabase/EN-LIGNE.md). */
const fs = require('fs'), path = require('path'), crypto = require('crypto');

/* ---------- base en mémoire ---------- */
const REFS = new Map();
{
  const sql = fs.readFileSync(path.join(__dirname, '..', '..', 'supabase', 'ovalia-1-en-ligne.sql'), 'utf8'), re = /\('([a-z0-9_]+:[a-z0-9_]+)',(\d+)\)/g;
  let m; while ((m = re.exec(sql))) REFS.set(m[1], +m[2]);
}
/* planchers, pointe et longueur (supabase/ovalia-3-anti-triche.sql) : { min, vmax, len } par tableau */
const FLOOR = new Map();
{
  const sql = fs.readFileSync(path.join(__dirname, '..', '..', 'supabase', 'ovalia-3-anti-triche.sql'), 'utf8'), re = /\('([a-z0-9_]+:[a-z0-9_]+)',(\d+),([\d.]+),(\d+)\)/g;
  let m; while ((m = re.exec(sql))) FLOOR.set(m[1], { min: +m[2], vmax: +m[3], len: +m[4] });
}
/* étape 4 (supabase/ovalia-4-tous-les-tableaux.sql) : les tableaux ajoutés, sans toucher aux anciens */
{
  const sql = fs.readFileSync(path.join(__dirname, '..', '..', 'supabase', 'ovalia-4-tous-les-tableaux.sql'), 'utf8'), re = /\('([a-z0-9_]+:[a-z0-9_]+)',(\d+),(\d+),([\d.]+),(\d+)\)/g;
  let m; while ((m = re.exec(sql))) if (!REFS.has(m[1])) { REFS.set(m[1], +m[2]); FLOOR.set(m[1], { min: +m[3], vmax: +m[4], len: +m[5] }); }
}
/* copie de public.ovalia_ghost_ok : le fantôme est-il celui d'un vrai tour de ce temps-là, sur ce circuit ? */
function ghostOk(code, cat, track, tMs, vmax, len) {
  if (typeof code !== 'string' || code.length > 40000 || !/^OVG1\.[A-Za-z0-9_-]+$/.test(code)) return false;
  const s = code.slice(5); if (s.length % 4 === 1) return false;
  const b = Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64'), e = b.length - 2; if (e < 8) return false;
  let h = 7; for (let k = 0; k < e; k++) h = (h * 31 + b[k]) % 65521;
  if (b[e] !== (h >> 8) || b[e + 1] !== (h & 255)) return false;
  let i = 0;
  const vint = () => { let v = 0, m = 1, x; do { if (i >= e || m > 4398046511104) return null; x = b[i++]; v += (x % 128) * m; m *= 128; } while (x >= 128); return v; };
  const str = () => { const n = vint(); if (n == null || n > 96 || i + n > e) return null; const t = b.slice(i, i + n).toString('utf8'); i += n; return t; };
  if (vint() !== 1) return false;
  if (str() !== cat || str() !== track) return false;
  const tc = vint(); if (tc == null || Math.abs(tc * 10 - tMs) > 20) return false;
  if (str() == null) return false;
  const n = vint(), T = tMs / 1000; if (n == null || n < 2 || n > 1000) return false;
  if (n > Math.floor(T / 0.12) + 3 || n < Math.min(990, Math.floor(T / 0.12 * 0.5))) return false;
  const p = [0, 0, 0, 0, 0, 0], cum = [0]; let px = 0, pz = 0, x0 = 0, z0 = 0;
  for (let k = 1; k <= n; k++) {
    for (let q = 0; q < 6; q++) { const u = vint(); if (u == null) return false; p[q] += u % 2 ? -(u + 1) / 2 : u / 2; if (Math.abs(p[q]) > 2e6) return false; }
    if (k === 1) { x0 = p[0]; z0 = p[2]; }
    else {
      const d = Math.hypot(p[0] - px, p[2] - pz) / 20;
      if (vmax > 0 && d > vmax * 0.25 + 3) return false;
      cum[k - 1] = cum[k - 2] + d;
      if (vmax > 0 && k > 10 && cum[k - 1] - cum[k - 11] > vmax * 1.1 * 1.2 + 2) return false;
    }
    px = p[0]; pz = p[2];
  }
  if (i !== e) return false;
  if (n < 990 && len > 0) { if (Math.hypot(px - x0, pz - z0) / 20 > Math.max(40, vmax * 0.4)) return false; if (cum[n - 1] < 0.75 * len) return false; }
  return true;
}
let db;
function reset() { db = { players: new Map(), bySecret: new Map(), sessions: new Map(), names: new Map(), times: new Map(), weeks: new Map(), saves: new Map(), savesPrev: new Map(), friends: new Map(), blocks: new Set(), reports: [], inbox: [], mailN: 0, calls: [] }; }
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
const who = (s) => { hashOk(s); const id = db.bySecret.get(s) || db.sessions.get(s); if (!id) raise('unknown'); return id; };
/* comptes (étape 2) : mot de passe et code de secours gardés en empreinte ; 10 essais faux : 15 min de blocage */
const sha = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
const passOk = (p) => { if (typeof p !== 'string' || p.length < 10 || p.length > 72) raise('pass'); return p; };          // ovalia-5 : 10 caractères au moins pour un nouveau mot de passe
const RESC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rescueMake = () => { const b = crypto.randomBytes(16); let s = ''; for (const x of b) s += RESC[x & 31]; return s; };
const rescueNorm = (c) => { const s = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return /^[A-HJ-NP-Z2-9]{16}$/.test(s) ? s : null; };
const byName = (n) => db.names.get(String(n || '').replace(/\s+/g, ' ').trim().toLowerCase());
const fail = (p) => { if ((p.fail | 0) >= 9) { p.fail = 0; p.until = Date.now() + 15 * 60000; } else p.fail = (p.fail | 0) + 1; };
const locked = (p) => p.until && p.until > Date.now();
const card = (id) => { const p = db.players.get(id), sv = db.saves.get(id); return { id, name: p.name, acc: !!p.pass, save: sv ? { rev: sv.rev, at: iso(sv.at), label: sv.label } : null }; };
const sessionAdd = (id, s) => { hashOk(s); if (db.bySecret.has(s)) raise('secret'); db.sessions.set(s, id); };
const fkey = (a, b) => a + '|' + b;
const friendRow = (x, y) => db.friends.get(fkey(x, y)) || db.friends.get(fkey(y, x)) || null;
const blocked = (a, b) => db.blocks.has(a + '|' + b);
const mail = (to, src, kind, data) => { if (src && blocked(to, src)) return; db.inbox.push({ id: ++db.mailN, player: to, src, kind, data: data || {}, at: now(), read: false }); };          // ovalia-5 : garde boîte de réception
const onl = (p) => !!(p.stAt && p.stAt > Date.now() - 150000);
const nameOk = (n) => { const s = String(n == null ? '' : n).replace(/\s+/g, ' ').trim(); if (!/^[0-9A-Za-zÀ-ÖØ-öø-ÿ][0-9A-Za-zÀ-ÖØ-öø-ÿ ._'-]{1,19}$/.test(s)) raise('name'); return s; };
const sortedTimes = (b) => [...(db.times.get(b) || new Map()).entries()].map(([p, o]) => ({ p, ...o })).sort((a, c) => a.t - c.t || a.at - c.at);
const rankOf = (b, pid) => { const i = sortedTimes(b).findIndex((o) => o.p === pid); return i < 0 ? null : i + 1; };
const weekRows = (w) => [...(db.weeks.get(w) || new Map()).entries()].map(([p, o]) => ({ p, ...o })).sort((a, c) => c.score - a.score || (a.tt == null ? 2147483647 : a.tt) - (c.tt == null ? 2147483647 : c.tt) || a.at - c.at);
let clock = 0; const now = () => Math.max(++clock, Date.now() * 1000 + (clock % 1000));
const iso = (us) => new Date(Math.floor(us / 1000)).toISOString();

function drop(id) {
  const p = db.players.get(id); db.players.delete(id); db.names.delete(p.name.toLowerCase()); db.saves.delete(id);
  for (const [s, v] of [...db.bySecret]) if (v === id) db.bySecret.delete(s);
  for (const [s, v] of [...db.sessions]) if (v === id) db.sessions.delete(s);
  for (const m of db.times.values()) m.delete(id); for (const m of db.weeks.values()) m.delete(id);
  for (const [k, f] of [...db.friends]) if (f.a === id || f.b === id) db.friends.delete(k);
  db.inbox = db.inbox.filter((m) => m.player !== id && m.src !== id);
}
const RPC = {
  ovalia_week_now: () => isoWeek(new Date()),
  ovalia_register({ p_secret, p_name }) {
    const s = hashOk(p_secret), n = nameOk(p_name), lo = n.toLowerCase(); let id = db.bySecret.get(s) || db.sessions.get(s);
    const owner = db.names.get(lo); if (owner && owner !== id) raise('name-taken');
    if (!id) { id = crypto.randomUUID(); db.players.set(id, { id, name: n }); db.bySecret.set(s, id); }
    else { const old = db.players.get(id); db.names.delete(old.name.toLowerCase()); old.name = n; }
    db.names.set(lo, id); return { id, name: n };
  },
  ovalia_me({ p_secret }) { return card(who(p_secret)); },
  ovalia_forget({ p_secret }) {
    const id = who(p_secret); if (db.players.get(id).pass) raise('need-pass');
    drop(id); return true;
  },
  /* ---------- étape 2 : comptes ---------- */
  ovalia_name_free({ p_name }) { return !db.names.has(nameOk(p_name).toLowerCase()); },
  ovalia_account_create({ p_secret, p_name, p_pass }) {
    const s = hashOk(p_secret), n = nameOk(p_name); passOk(p_pass);
    let id = db.bySecret.get(s) || db.sessions.get(s);
    if (id && db.players.get(id).pass) raise('has-pass');
    const owner = db.names.get(n.toLowerCase()); if (owner && owner !== id) raise('name-taken');
    if (!id) { id = crypto.randomUUID(); db.players.set(id, { id, name: n }); db.bySecret.set(s, id); }
    const p = db.players.get(id); db.names.delete(p.name.toLowerCase()); p.name = n; db.names.set(n.toLowerCase(), id);
    const code = rescueMake(); p.pass = sha(p_pass); p.rescue = sha(code); p.fail = 0; p.until = 0;
    return Object.assign(card(id), { rescue: code });
  },
  ovalia_login({ p_secret, p_name, p_pass }) {
    hashOk(p_secret); const id = byName(p_name), p = id && db.players.get(id);
    if (!p || !p.pass) return { err: 'login' };
    if (locked(p)) return { err: 'locked' };
    if (typeof p_pass !== 'string' || sha(p_pass) !== p.pass) { fail(p); return { err: 'login' }; }
    p.fail = 0; p.until = 0; sessionAdd(id, p_secret); return card(id);
  },
  ovalia_rescue({ p_secret, p_name, p_code, p_pass }) {
    hashOk(p_secret); passOk(p_pass); const id = byName(p_name), p = id && db.players.get(id), c = rescueNorm(p_code);
    if (!p || !p.rescue) return { err: 'rescue' };
    if (locked(p)) return { err: 'locked' };
    if (!c || sha(c) !== p.rescue) { fail(p); return { err: 'rescue' }; }
    const code = rescueMake(); p.pass = sha(p_pass); p.rescue = sha(code); p.fail = 0; p.until = 0; sessionAdd(id, p_secret);
    return Object.assign(card(id), { rescue: code });
  },
  ovalia_pass_set({ p_secret, p_old, p_new }) {
    const id = who(p_secret), p = db.players.get(id); passOk(p_new); if (!p.pass) raise('no-pass');
    if (locked(p)) return { err: 'locked' };
    if (typeof p_old !== 'string' || sha(p_old) !== p.pass) { fail(p); return { err: 'pass-wrong' }; }
    p.pass = sha(p_new); p.fail = 0; for (const [tok, id] of [...db.sessions]) if (id === p.id && tok !== p_secret) db.sessions.delete(tok); return { ok: true };          // ovalia-5 : autres sessions révoquées
  },
  ovalia_rescue_new({ p_secret, p_pass }) {
    const id = who(p_secret), p = db.players.get(id); if (!p.pass) raise('no-pass');
    if (locked(p)) return { err: 'locked' };
    if (typeof p_pass !== 'string' || sha(p_pass) !== p.pass) { fail(p); return { err: 'pass-wrong' }; }
    const code = rescueMake(); p.rescue = sha(code); p.fail = 0; return { rescue: code };
  },
  ovalia_logout({ p_secret }) {
    hashOk(p_secret); if (db.sessions.delete(p_secret)) return true;
    const id = db.bySecret.get(p_secret); if (id && db.players.get(id).pass) db.bySecret.delete(p_secret);
    return true;
  },
  ovalia_account_delete({ p_secret, p_pass }) {
    const id = who(p_secret), p = db.players.get(id);
    if (p.pass) { if (locked(p)) return { err: 'locked' }; if (typeof p_pass !== 'string' || sha(p_pass) !== p.pass) { fail(p); return { err: 'pass-wrong' }; } }
    drop(id); return { ok: true };
  },
  /* ---------- étape 2 : amis, présence, messages ---------- */
  ovalia_friend_add({ p_secret, p_name }) {
    const pid = who(p_secret), tid = byName(p_name); if (!tid) raise('no-player'); if (tid === pid) raise('self');
    if (blocked(pid, tid) || blocked(tid, pid)) raise('blocked');          // ovalia-5 : garde demandes d'ami, deux sens
    const t = db.players.get(tid), f = friendRow(pid, tid);
    if (f) { if (f.ok || f.a === pid) return { k: f.ok ? 'ok' : 'out', id: tid, name: t.name }; f.ok = true; mail(tid, pid, 'acc'); return { k: 'ok', id: tid, name: t.name }; }
    if ([...db.friends.values()].filter((x) => x.a === pid || x.b === pid).length >= 200) raise('friends-full');
    db.friends.set(fkey(pid, tid), { a: pid, b: tid, ok: false }); mail(tid, pid, 'req');
    return { k: 'out', id: tid, name: t.name };
  },
  ovalia_friend_answer({ p_secret, p_id, p_ok }) {
    const pid = who(p_secret), f = db.friends.get(fkey(p_id, pid)); if (!f || f.ok) return false;
    if (p_ok) { f.ok = true; mail(p_id, pid, 'acc'); } else db.friends.delete(fkey(p_id, pid));
    db.inbox = db.inbox.filter((m) => !(m.player === pid && m.src === p_id && m.kind === 'req'));
    return true;
  },
  ovalia_friend_del({ p_secret, p_id }) { const pid = who(p_secret); db.friends.delete(fkey(pid, p_id)); db.friends.delete(fkey(p_id, pid)); return true; },
  ovalia_friends({ p_secret }) {
    const pid = who(p_secret);
    return [...db.friends.values()].filter((f) => f.a === pid || f.b === pid).map((f) => {
      const oid = f.a === pid ? f.b : f.a, p = db.players.get(oid), on = onl(p), k = f.ok ? 'ok' : f.a === pid ? 'out' : 'in';
      return { id: oid, n: p.name, k, on, s: on ? p.st : null, room: on && k === 'ok' ? p.room || null : null, seen: iso((p.stAt || Date.now()) * 1000) };
    }).sort((x, y) => (y.on - x.on) || x.k.localeCompare(y.k) || x.n.toLowerCase().localeCompare(y.n.toLowerCase()));
  },
  ovalia_ping({ p_secret, p_st, p_room }) {
    const pid = who(p_secret), p = db.players.get(pid);
    p.st = ['menu', 'solo', 'race', 'room'].includes(p_st) ? p_st : 'menu'; p.room = /^[A-HJ-NP-Z2-9]{6}([A-HJ-NP-Z2-9]{2})?$/.test(p_room || '') ? p_room : null; p.stAt = Date.now();          // codes de 8 caractères, anciens de 6 acceptés
    const inv = db.inbox.filter((m) => m.player === pid && m.kind === 'inv' && !m.read && m.at > (Date.now() - 15 * 60000) * 1000).sort((x, y) => y.at - x.at)
      .map((m) => ({ id: m.id, n: db.players.get(m.src).name, p: m.src, d: m.data, at: iso(m.at) }));
    const fr = [...db.friends.values()].filter((f) => f.ok && (f.a === pid || f.b === pid)).map((f) => db.players.get(f.a === pid ? f.b : f.a));
    return { unread: db.inbox.filter((m) => m.player === pid && !m.read).length, req: [...db.friends.values()].filter((f) => f.b === pid && !f.ok).length, on: fr.filter(onl).length, inv };
  },
  ovalia_inbox_get({ p_secret }) {
    const pid = who(p_secret), L = db.inbox.filter((m) => m.player === pid).sort((x, y) => y.at - x.at).slice(0, 40);
    const r = L.map((m) => ({ id: m.id, k: m.kind, n: m.src && db.players.get(m.src) ? db.players.get(m.src).name : null, p: m.src, d: m.data, at: iso(m.at), new: !m.read }));
    for (const m of db.inbox) if (m.player === pid) m.read = true;
    return r;
  },
  ovalia_invite({ p_secret, p_to, p_code, p_k, p_t }) {
    const pid = who(p_secret); if (!/^[A-HJ-NP-Z2-9]{6}([A-HJ-NP-Z2-9]{2})?$/.test(p_code || '')) raise('room');
    const f = friendRow(pid, p_to); if (!f || !f.ok) raise('not-friend');
    db.inbox = db.inbox.filter((m) => !(m.player === p_to && m.src === pid && m.kind === 'inv' && !m.read));
    const w = (v) => (/^[a-z0-9_]{1,24}$/.test(v || '') ? v : null);
    mail(p_to, pid, 'inv', { c: p_code, k: w(p_k), t: w(p_t) }); return true;
  },
  ovalia_submit_time({ p_secret, p_board, p_t_ms, p_ghost }) {
    const pid = who(p_secret), m = /^(?:tt|wk:([0-9]{6})):([a-z0-9_]{1,24}):([a-z0-9_]{1,24})(?::m[0-2])?$/.exec(p_board || '');          // ovalia-6 : suffixe de mode, contre-la-montre seulement
    if (!m || (p_board.startsWith('wk:') && /:m[0-2]$/.test(p_board))) raise('board'); if (m[1] && !weekOk(+m[1])) raise('week');
    const ref = REFS.get(m[2] + ':' + m[3]); if (!ref) raise('board');
    const F = FLOOR.get(m[2] + ':' + m[3]) || { min: Math.round(ref * 0.55), vmax: 0, len: 0 };
    if (!Number.isInteger(p_t_ms) || p_t_ms < Math.max(5000, F.min) || p_t_ms > 900000) raise('time');
    const g = p_ghost == null ? null : String(p_ghost);
    if ((g != null || p_board.startsWith('tt:')) && !ghostOk(g, m[2], m[3], p_t_ms, F.vmax, F.len)) raise('ghost');
    if (!db.times.has(p_board)) db.times.set(p_board, new Map());
    const T = db.times.get(p_board), old = T.get(pid), better = !old || p_t_ms < old.t;
    if (better) {
      T.set(pid, { t: p_t_ms, ghost: g, at: now() }); sortedTimes(p_board).forEach((o, i) => { if (i >= 20 && o.ghost) T.get(o.p).ghost = null; });
      if (p_board.startsWith('tt:') && !/:m[0-2]$/.test(p_board)) for (const [fp, o] of T) {          // mails « battu » : tableau historique seulement
        if (fp === pid) continue; const f = friendRow(pid, fp); if (f && f.ok && o.t > p_t_ms && (!old || o.t <= old.t)) mail(fp, pid, 'beat', { b: p_board, t: p_t_ms }); }
    }
    return { best: Math.min(old ? old.t : p_t_ms, p_t_ms), improved: better, rank: rankOf(p_board, pid), total: T.size };
  },
  ovalia_board({ p_board, p_limit, p_secret }) {
    if (!p_board || p_board.length > 64) raise('board');
    const L = sortedTimes(p_board), lim = Math.max(1, Math.min(p_limit == null ? 20 : p_limit, 50));
    let me = null; if (p_secret) { const pid = db.bySecret.get(p_secret); if (pid) { const r = rankOf(p_board, pid); if (r) me = { r, t: L[r - 1].t }; } }
    return { top: L.slice(0, lim).map((o, i) => ({ r: i + 1, p: o.p, n: db.players.get(o.p).name, t: o.t, g: !!o.ghost })), me, open: REFS.has(p_board.replace(/^(tt|wk:\d{6}):/, '').replace(/:m[0-2]$/, '')), total: L.length };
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
  /* C46 v7 : miroir de docs/supabase/ovalia-8-medailles-semaine.sql (preuve recalculée, sans les refs : le faux
     serveur ne connaît pas lapReal, il vérifie kind/need/métriques et la cohérence du chrono) */
  ovalia_week_submit2({ p_secret, p_week, p_m, p_tt_ms, p_proof }) {
    const pid = who(p_secret); if (!weekOk(p_week)) raise('week');
    if (!Array.isArray(p_m) || p_m.length !== 3 || p_m.some((v) => !Number.isInteger(v) || v < 0 || v > 3)) raise('medals');
    let tt = p_tt_ms == null ? null : p_tt_ms; if (tt != null && (tt < 5000 || tt > 900000)) tt = null;
    const nm = [0, 0, 0], pp = Array.isArray(p_proof) ? p_proof : [];
    const q0 = pp[0];
    if (q0 && q0.kind === 'tt' && tt != null && Math.abs((q0.tt || 0) * 1000 - tt) < 11 && /^[a-z0-9_]{1,24}$/.test(q0.cat || '') && /^[a-z0-9_]{1,24}$/.test(q0.track || '')) nm[0] = Math.min(p_m[0], q0.m | 0);
    else tt = null;
    for (const i of [1, 2]) {
      const q = pp[i]; if (!q || !['rank', 'gain', 'passes'].includes(q.kind) || !Array.isArray(q.need) || q.need.length !== 3) continue;
      const [a, b, c] = q.need, field = q.field | 0, laps = q.laps | 0, grid = q.grid | 0;
      if (field < 2 || field > 40 || laps < 1 || laps > 30 || grid < 1 || grid > field || !(q.rank >= 1) || q.rank > field) continue;
      if (q.gain > grid - 1 || q.passes < 0 || q.passes > laps * field) continue;
      if (q.kind === 'rank' && !(c === 1 && b >= 2 && b <= 3 && a >= b && a <= 8)) continue;
      if (q.kind === 'gain' && !(a >= 1 && a <= 4 && b >= a && b <= 8 && c >= b && c <= 12)) continue;
      if (q.kind === 'passes' && !(a >= 1 && a <= 5 && b >= a && b <= 10 && c >= b && c <= 15)) continue;
      const calc = q.kind === 'rank' ? (q.rank <= c ? 3 : q.rank <= b ? 2 : q.rank <= a ? 1 : 0)
        : q.kind === 'gain' ? (q.gain >= c ? 3 : q.gain >= b ? 2 : q.gain >= a ? 1 : 0)
        : (q.passes >= c ? 3 : q.passes >= b ? 2 : q.passes >= a ? 1 : 0);
      nm[i] = Math.min(p_m[i], calc);
    }
    if (!db.weeks.has(p_week)) db.weeks.set(p_week, new Map());
    const W = db.weeks.get(p_week), o = W.get(pid);
    const m = o ? o.m.map((v, i) => Math.max(v, nm[i])) : nm;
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
    db.savesPrev.set(pid, { data: o.data, rev: o.rev, label: o.label, at: o.at });          // ovalia-5 : version précédente gardée
    Object.assign(o, { data: p_data, rev: o.rev + 1, label: lab, at: now() }); return { rev: o.rev, at: iso(o.at) };
  },
  ovalia_save_get({ p_secret }) { const pid = who(p_secret), o = db.saves.get(pid); return o ? { data: o.data, rev: o.rev, at: iso(o.at), label: o.label } : null; },
  ovalia_save_prev_get({ p_secret }) { const pid = who(p_secret), o = db.savesPrev.get(pid); return o ? { data: o.data, rev: o.rev, at: iso(o.at), label: o.label } : null; },
  /* ---------- ovalia-5 : modération, sessions, présence ---------- */
  ovalia_report({ p_secret, p_name, p_text, p_room }) {
    const pid = who(p_secret);
    if (!String(p_name || '').trim() || !String(p_text || '').trim()) raise('report');
    if (db.reports.filter((r) => r.reporter === pid && r.at > Date.now() - 864e5).length >= 20) raise('rate');
    db.reports.push({ reporter: pid, name: String(p_name).trim().slice(0, 24), text: String(p_text).trim().slice(0, 80), room: String(p_room || '').slice(0, 8), at: Date.now() });
    return { ok: true };
  },
  ovalia_block({ p_secret, p_name, p_on }) {
    const pid = who(p_secret), tid = byName(String(p_name || '').trim());
    if (!tid) raise('no-player'); if (tid === pid) raise('self');
    if (p_on) { db.blocks.add(pid + '|' + tid); db.friends.delete(fkey(pid, tid)); db.friends.delete(fkey(tid, pid));
      db.inbox = db.inbox.filter((m) => !(m.player === pid && m.src === tid && !m.read)); }
    else db.blocks.delete(pid + '|' + tid);
    return { ok: true };
  },
  ovalia_sessions_revoke_others({ p_secret }) {
    const pid = who(p_secret); let n = 0;
    for (const [tok, id] of [...db.sessions]) if (id === pid && tok !== p_secret) { db.sessions.delete(tok); n++; }
    return { ok: true, revoked: n };
  },
  ovalia_presence_clear({ p_secret }) { const p = db.players.get(who(p_secret)); p.st = null; p.room = null; p.stAt = 0; return { ok: true }; }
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
let refN = 0, presLag = 0;          // presLag : présence du canal des salons publics retardée (ms), comme un Realtime lent à la propager (/sb/__lag?pres=…)
const lagged = (topic, fn) => { if (presLag && /LOBBY/.test(topic)) setTimeout(fn, presLag); else fn(); };
function wsSend(c, o) { if (c.closed) return; const p = Buffer.from(JSON.stringify(o)); let h; if (p.length < 126) h = Buffer.from([0x81, p.length]); else if (p.length < 65536) { h = Buffer.alloc(4); h[0] = 0x81; h[1] = 126; h.writeUInt16BE(p.length, 2); } else { h = Buffer.alloc(10); h[0] = 0x81; h[1] = 127; h.writeBigUInt64BE(BigInt(p.length), 2); } try { c.sock.write(Buffer.concat([h, p])); } catch (e) { /* fermé */ } }
function presenceOf(topic) { const o = {}; for (const [, e] of topics.get(topic) || []) if (e.meta) (o[e.key] = o[e.key] || { metas: [] }).metas.push({ ...e.meta, phx_ref: e.ref }); return o; }
function toOthers(topic, from, msg) { for (const [c] of topics.get(topic) || []) if (c !== from) wsSend(c, msg); }
function toAll(topic, msg) { for (const [c] of topics.get(topic) || []) wsSend(c, msg); }
function leaveTopic(c, topic) {
  const T = topics.get(topic); if (!T || !T.has(c)) return; const e = T.get(c); T.delete(c);
  if (e.meta) { const msg = { topic, event: 'presence_diff', payload: { joins: {}, leaves: { [e.key]: { metas: [{ ...e.meta, phx_ref: e.ref }] } } }, ref: null }; lagged(topic, () => toAll(topic, msg)); }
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
    const st = presLag && /LOBBY/.test(topic) ? {} : presenceOf(topic);          // présence lente : la liste des présents arrive vide
    setTimeout(() => wsSend(c, { topic, event: 'presence_state', payload: st, ref: null }), 20);
    return;
  }
  const T = topics.get(topic); if (!T || !T.has(c)) return;
  if (event === 'phx_leave') { leaveTopic(c, topic); c.topics.delete(topic); wsSend(c, { topic, event: 'phx_reply', payload: { status: 'ok', response: {} }, ref }); return; }
  if (event === 'presence' && payload && payload.event === 'track') {
    const e = T.get(c), old = e.meta ? { ...e.meta, phx_ref: e.ref } : null; e.meta = payload.payload || {}; e.ref = 'r' + (++refN);
    const msg = { topic, event: 'presence_diff', payload: { joins: { [e.key]: { metas: [{ ...e.meta, phx_ref: e.ref, ...(old ? { phx_ref_prev: old.phx_ref } : {}) }] } }, leaves: old ? { [e.key]: { metas: [old] } } : {} }, ref: null };
    lagged(topic, () => toAll(topic, msg));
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
    if (req.url.startsWith('/sb/__lag')) { const m = /pres=(\d+)/.exec(req.url); presLag = m ? +m[1] : 0; res.writeHead(200); res.end('ok'); return true; }
    if (req.url === '/sb/__reset') { reset(); module.exports.down = false; res.writeHead(200); res.end('ok'); return true; }
    if (req.url === '/sb/__db') {
      const o = { players: [...db.players.values()], times: Object.fromEntries([...db.times].map(([b, m]) => [b, [...m].map(([p, x]) => ({ p, t: x.t, g: !!x.ghost }))])), weeks: Object.fromEntries([...db.weeks].map(([w, m]) => [w, [...m.values()]])), saves: [...db.saves].map(([p, s]) => ({ p, rev: s.rev, len: s.data.length, label: s.label })), sessions: db.sessions.size, friends: [...db.friends.values()], blocks: [...db.blocks], reports: db.reports, inbox: db.inbox, calls: db.calls, topics: [...topics].map(([t, m]) => [t, [...m.values()].map((e) => e.key)]) };
      res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); return true;
    }
    const m = /^\/sb\/rest\/v1\/rpc\/([a-z_0-9]+)$/.exec(req.url.split('?')[0]);
    if (m && req.method === 'POST') { rest(req, res, m[1]); return true; }
    res.writeHead(404); res.end(); return true;
  },
  upgrade
};
/* pannes pour les bancs : couper la connexion Realtime de tout le monde, ou ne plus répondre aux battements */
function cutAll() { for (const c of [...conns]) { try { c.sock.destroy(); } catch (e) { /* */ } } }
module.exports = { hook, reset, get db() { return db; }, cutAll, down: false, isoWeek };

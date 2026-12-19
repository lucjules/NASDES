'use strict';
/* =====================================================================
   15zzf. HUD PAR CATÉGORIE, HABILLAGE TÉLÉ, ÉCRAN DE CHARGEMENT, PODIUM (plan 2027 · lot 13 · 07-interface-son-camera.md §1 et §2)
   - Préréglage « Selon la catégorie » (par défaut) : karting minimal, ovale avec pneus et écarts, monoplace avec delta,
     classement relatif et compte-tours à LED, GT et endurance avec relatif multi-classes, drift sans classement.
   - Habillage télé (caméras TV et hélicoptère, préréglage « Télé », replay) : bandeau de duel quand deux voitures sont à
     moins de 0,5 s, étiquettes des pilotes au-dessus des voitures, pastille « REDIFFUSION » au replay.
   - Écran de chargement : le tracé du circuit qui tourne, sa longueur, ses virages, son inclinaison et le record.
   - Podium : éclairage de cinéma (trois projecteurs sur les marches, fond plus sombre).
   ===================================================================== */
{
  const G = Game;

  /* ---------- HUD selon la catégorie ---------- */
  const FAM = {
    kart: { hide: ['tower', 'wx', 'cast'], opt: { map: 0, delta: 0, tyres: 0, relative: 0 } },
    ovale: { hide: ['wx'], opt: { map: 1, delta: 0, tyres: 1, relative: 0 } },
    terre: { hide: ['wx'], opt: { map: 1, delta: 0, tyres: 0, relative: 0 } },
    mono: { hide: [], opt: { map: 1, delta: 1, tyres: 1, relative: 1 } },
    gt: { hide: [], opt: { map: 1, delta: 1, tyres: 1, relative: 1 } },
    drift: { hide: ['tower', 'wx'], opt: { map: 0, delta: 0, tyres: 0, relative: 0 } },
    spec: { hide: ['wx', 'cast'], opt: { map: 1, delta: 0, tyres: 0, relative: 0 } }
  };
  const OF = { kart: 'kart', stock: 'ovale', late: 'ovale', truck: 'ovale', legends: 'ovale', retro: 'ovale', dirt: 'terre', mod: 'terre', sprint: 'terre', midget: 'terre', smod: 'terre',
    gp: 'mono', fe: 'mono', freg: 'mono', indy: 'mono', gt: 'gt', endu: 'gt', proto: 'gt', hyper: 'gt', drift: 'drift', rx: 'spec', derby: 'spec', mower: 'spec', monster: 'spec' };
  function familyOf(g) {
    const d = g.curDisc || {}; let f = d.scoring === 'drift' ? 'drift' : OF[d.id] || OF[d.disc] || 'ovale';
    if (f === 'ovale' && Track.dirt) f = 'terre';          // camions et late models sur la terre
    return f;
  }
  HUD_PRESETS.unshift({ id: 'auto', name: 'Selon la catégorie', hide: [], opt: {}, pos: {} });
  const oSan = laySan;
  laySan = function (d) {          // les joueurs qui n'avaient jamais touché à la disposition passent au nouveau préréglage par défaut
    const o = oSan.apply(this, arguments), h = d && d.hud;
    const untouched = !Object.keys(o.hud.hide).length && !Object.keys(o.hud.pos).length && !Object.keys(o.hud.sz).length;
    if (!h || (!h.m && o.hud.p === 'std' && untouched)) o.hud.p = 'auto';
    o.hud.m = 1; return o;
  };
  const FCLS = Object.keys(FAM).map((k) => 'hf-' + k);
  function applyFamily(g) {
    if (!g.root || !g.root.meta) return;
    const L = Lay.data(g).hud, on = L.p === 'auto', f = on ? familyOf(g) : null;
    document.body.classList.remove(...FCLS); if (!on) return;
    const P = FAM[f]; L.hide = {}; for (const h of P.hide) L.hide[h] = 1;
    Object.assign(g.profile.opt, P.opt); document.body.classList.add('hf-' + f); document.body.classList.toggle('nomap', !P.opt.map); Lay.apply(g);          // nomap : posé par applyOptions avant que la catégorie soit connue
    g._hudFam = f;
  }
  const oPreset = Lay.preset;
  Lay.preset = function (g, id) { const r = oPreset.apply(this, arguments); applyFamily(g); return r; };
  const oStart = G.startRace;
  G.startRace = function () { const r = oStart.apply(this, arguments); try { applyFamily(this); } catch (e) { console.warn(e); } return r; };

  /* ---------- habillage télé ---------- */
  const tvOn = (g) => Replay.on.v || ChaseCam.mode >= 4 || (g.root && g.root.meta && Lay.data(g).hud.p === 'tv');
  let duelEl = null, tagBox = null, bugEl = null; const tags = [];
  function dom() {
    if (duelEl) return;
    duelEl = document.createElement('div'); duelEl.id = 'duel'; duelEl.setAttribute('aria-live', 'polite'); document.body.appendChild(duelEl);
    tagBox = document.createElement('div'); tagBox.id = 'ctags'; tagBox.setAttribute('aria-hidden', 'true'); document.body.appendChild(tagBox);
    for (let i = 0; i < 8; i++) { const e = document.createElement('div'); e.className = 'ctag'; e.innerHTML = '<i></i><span></span>'; tagBox.appendChild(e); tags.push(e); }
    bugEl = document.createElement('div'); bugEl.id = 'rpBug'; bugEl.innerHTML = '<i></i><span></span>'; document.body.appendChild(bugEl);
    const st = document.createElement('style');
    st.textContent = '#duel{position:fixed;left:50%;top:calc(17vh + env(safe-area-inset-top));transform:translateX(-50%);z-index:6;display:none;padding:6px 14px;border-radius:8px;background:rgba(10,14,24,.86);border-left:4px solid var(--accent,#ff8c1a);color:#fff;font:700 15px/1.2 "Barlow Condensed",Barlow,sans-serif;letter-spacing:.02em;white-space:nowrap;pointer-events:none}' +
      '#duel.on{display:block}#duel b{color:#ffd23f;font-weight:800}' +
      '#ctags{position:fixed;inset:0;pointer-events:none;z-index:5;overflow:hidden}.ctag{position:absolute;left:0;top:0;display:none;align-items:center;gap:4px;padding:1px 6px 1px 0;border-radius:4px;background:rgba(10,14,24,.78);color:#fff;font:700 12px/1.3 "Barlow Condensed",Barlow,sans-serif;white-space:nowrap;transform:translate(-50%,-100%)}' +
      '.ctag i{display:block;width:4px;align-self:stretch;border-radius:4px 0 0 4px}.ctag.me{background:rgba(255,196,0,.9);color:#111}' +
      '#rpBug{position:fixed;left:calc(12px + env(safe-area-inset-left));top:calc(10px + env(safe-area-inset-top));z-index:9;display:none;align-items:center;gap:6px;padding:3px 10px;border-radius:6px;background:rgba(10,14,24,.8);color:#fff;font:800 13px/1.3 "Barlow Condensed",Barlow,sans-serif;letter-spacing:.08em;pointer-events:none}' +
      '#rpBug i{width:9px;height:9px;border-radius:50%;background:#ff3b3b}body.replay:not(.photo) #rpBug{display:flex}body.photo #ctags,body.photo #duel{display:none}' +
      'body.hf-kart #gearN,body.hf-kart #rpm,body.hf-drift #gearN{display:none}' +
      'body.hf-mono #rpm{height:9px;background:repeating-linear-gradient(90deg,rgba(255,255,255,.14) 0 9%,transparent 9% 11%)}body.hf-mono #rpmFill{-webkit-mask:repeating-linear-gradient(90deg,#000 0 9%,transparent 9% 11%);mask:repeating-linear-gradient(90deg,#000 0 9%,transparent 9% 11%);background:linear-gradient(90deg,#38e07b 0 55%,#ff3b3b 55% 80%,#4db5ff 80%)}' +
      '@media (prefers-reduced-motion:reduce){#raceLoad .rlMap canvas{animation:none!important}}' +
      '#raceLoad .rlMap{display:flex;justify-content:center;margin:6px 0 2px}#raceLoad .rlMap canvas{width:150px;height:150px;animation:rlTurn 24s linear infinite}@keyframes rlTurn{to{transform:rotate(360deg)}}' +
      '#raceLoad .rlFacts{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;margin:6px 0;font-size:14px;opacity:.92}#raceLoad .rlFacts b{color:#ffd23f}';
    document.head.appendChild(st);
  }
  const fmtGap = (v) => { const s = v.toFixed(2); return I18N.lang === 'fr' ? s.replace('.', ',') : s; };
  let duelT = 0, duelTxt = '';
  function duel(g, dt) {
    duelT -= dt; if (duelT > 0) return; duelT = 0.25;
    const R = g.race; let txt = '';
    if (!Replay.on.v && R && R.state === 'green' && R.flag !== 'yellow' && tvOn(g)) {
      const run = g.cars.filter((c) => !c.gone && !c.out && !c.pit && !c.finished && !c.absent).sort((a, b) => a.rank - b.rank);
      let best = null;
      for (let i = 0; i + 1 < run.length && i < 12; i++) {
        const a = run[i], b = run[i + 1], v = Math.max(10, Math.hypot(b.vx, b.vz)), gap = (a.dist - b.dist) / v;
        if (gap < 0 || gap >= 0.5) continue;
        const me = a === g.player || b === g.player;
        if (!best || (me && !best.me)) best = { a, b, gap, me };
        if (me) break;
      }
      if (best) {
        const left = Math.max(0, (R.laps || 0) - (best.a.lapNo || 1) + 1);
        txt = left <= 1 ? T('{a} / {b} · {g} s · dernier tour', { a: best.a.name, b: best.b.name, g: fmtGap(best.gap) }) : T('{a} / {b} · {g} s · {n} tours', { a: best.a.name, b: best.b.name, g: fmtGap(best.gap), n: left });
      }
    }
    if (txt !== duelTxt) { duelTxt = txt; duelEl.textContent = txt; duelEl.classList.toggle('on', !!txt); }
  }
  const V = new THREE.Vector3();
  function labels(g) {
    const cam = g.camera, show = tvOn(g) && !Photo.on && g.race && g.race.state !== 'menu' && !g.overlayOpen() && !(typeof Podium !== 'undefined' && Podium.on);
    let k = 0;
    if (show && cam) {
      const W = innerWidth, H = innerHeight, list = [];
      for (const c of g.cars) {
        if (c.gone || c.absent || !c.group || !c.group.visible) continue;
        const d = Math.hypot(c.x - cam.position.x, c.z - cam.position.z); if (d > 170 || d < 3) continue;
        V.set(c.x, (c.y || 0) + 2.1, c.z).project(cam); if (V.z > 1 || Math.abs(V.x) > 0.95 || Math.abs(V.y) > 0.92) continue;
        list.push({ c, d, x: (V.x + 1) / 2 * W, y: (1 - V.y) / 2 * H });
      }
      list.sort((a, b) => a.d - b.d);
      for (const o of list) {
        if (k >= tags.length) break; const e = tags[k++], c = o.c;
        const txt = (Replay.on.v ? '#' + c.num : 'P' + c.rank) + ' ' + c.name;
        if (e._t !== txt) { e._t = txt; e.lastChild.textContent = txt; e.firstChild.style.background = hex6(c.color); e.classList.toggle('me', c === g.player); }
        e.style.transform = 'translate(' + o.x.toFixed(0) + 'px,' + o.y.toFixed(0) + 'px) translate(-50%,-100%)'; e.style.opacity = String(clamp(1.3 - o.d / 170, 0.35, 1).toFixed(2));
        if (e.style.display !== 'flex') e.style.display = 'flex';
      }
    }
    for (; k < tags.length; k++) if (tags[k].style.display !== 'none') tags[k].style.display = 'none';
  }
  const oUpd = G.update;
  G.update = function (dt) { const r = oUpd.apply(this, arguments); dom(); duel(this, dt); return r; };
  const oRender = G.render;
  G.render = function () {
    const r = oRender.apply(this, arguments); dom();
    try { labels(this); } catch (e) {}
    if (bugEl && Replay.on.v) { const t = T('REDIFFUSION'); if (bugEl.lastChild.textContent !== t) bugEl.lastChild.textContent = t; }
    return r;
  };

  /* ---------- écran de chargement : tracé, fiche du circuit, record ---------- */
  function record(id) {
    let best = null;
    const tt = Save.quick && Save.quick.tt; if (tt) for (const k in tt) if (k.split(':')[1] === id && tt[k] && isFinite(tt[k].t) && (!best || tt[k].t < best)) best = tt[k].t;
    const cr = G.career; if (cr && cr.records && cr.records[id] && isFinite(cr.records[id].t) && (!best || cr.records[id].t < best)) best = cr.records[id].t;
    return best;
  }
  function corners() {          // virages : morceaux courbes de plus de 15° ; un virage d'ovale de 150° ou plus compte pour deux (virages 1-2, 3-4)
    const N = Math.max(200, Math.round(Track.total / 4)), ds = Track.total / N; let n = 0, run = 0, sgn = 0;
    const close = () => { const a = Math.abs(run) * 180 / Math.PI; if (a >= 15) n += a >= 150 ? 2 : 1; run = 0; };
    for (let i = 0; i <= N; i++) { const k = Track.curvAt(i * ds), s = Math.abs(k) < 1 / 900 ? 0 : Math.sign(k); if (s !== sgn) { close(); sgn = s; } if (s) run += k * ds; }
    close(); return n;
  }
  function outline(cv) {
    const g = cv.getContext('2d'), F = { x: 0, z: 0 }, pts = [], N = 220; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < N; i++) { Track.frame(i / N * Track.total, F); pts.push([F.x, F.z]); x0 = Math.min(x0, F.x); x1 = Math.max(x1, F.x); z0 = Math.min(z0, F.z); z1 = Math.max(z1, F.z); }
    const S = cv.width, k = (S - 24) / Math.max(1, x1 - x0, z1 - z0), ox = S / 2 - (x0 + x1) / 2 * k, oz = S / 2 - (z0 + z1) / 2 * k;
    g.clearRect(0, 0, S, S); g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo : g.moveTo).call(g, ox + p[0] * k, oz + p[1] * k)); g.closePath();
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 9; g.stroke(); g.strokeStyle = '#f3efe6'; g.lineWidth = 4.5; g.stroke();
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(ox + pts[0][0] * k, oz + pts[0][1] * k, 5, 0, TAU); g.fill();          // ligne de départ
  }
  function facts(g, built) {
    const box = document.querySelector('#raceLoad .rlBox'); if (!box) return;
    let f = $('rlFacts'), m = $('rlMap');
    if (!f) { f = document.createElement('div'); f.id = 'rlFacts'; f.className = 'rlFacts'; const sub = $('rlSub'); sub.parentNode.insertBefore(f, sub.nextSibling); }
    if (!m) { m = document.createElement('div'); m.id = 'rlMap'; m.className = 'rlMap'; m.setAttribute('aria-hidden', 'true'); m.innerHTML = '<canvas width="300" height="300"></canvas>'; f.parentNode.insertBefore(m, f); }
    const q = Save.quick && Save.quick.last, id = built ? Track.id : q && TRACKS[q.track] ? q.track : Track.id, def = TRACKS[id] || Track.def, out = [];
    const len = built ? Track.total : def && def.len;
    if (len) out.push(T('Longueur') + ' <b>' + (len / 1000).toFixed(2).replace('.', I18N.lang === 'fr' ? ',' : '.') + ' km</b>');
    if (built) { out.push(T('Virages') + ' <b>' + corners() + '</b>'); const b = Math.round((Track.bankMax || 0) * 180 / Math.PI); if (b > 0) out.push(T('Inclinaison') + ' <b>' + b + '°</b>'); }
    const r = record(id); out.push(T('Record') + ' <b>' + (r ? fmtTime(r) : '—') + '</b>');
    f.innerHTML = out.map((s) => '<span>' + s + '</span>').join('');
    m.style.display = built ? '' : 'none'; if (built) try { outline(m.firstChild); } catch (e) { m.style.display = 'none'; }
  }
  const oRun = Loader.run, oShow = Loader.show, oAfter = Loader.after;
  Loader.run = function (g, fn) { const r = oRun.call(this, g, () => { fn(); try { facts(g, true); } catch (e) {} }); try { facts(g, false); } catch (e) {} return r; };
  Loader.show = function (g, pre) { const r = oShow.apply(this, arguments); try { facts(g, !pre && !!Track.total); } catch (e) {} return r; };
  Loader.after = function (g) { const r = oAfter.apply(this, arguments); try { facts(g, true); } catch (e) {} return r; };

  /* ---------- podium : éclairage de cinéma ---------- */
  const oPod = Podium.start;
  let lit = null;
  Podium.start = function (g) {
    const r = oPod.apply(this, arguments);
    try {
      const sc = Podium.scene;
      if (sc && !lit) {
        lit = [];
        sc.traverse((o) => { if (o.isHemisphereLight) o.intensity *= 0.75; else if (o.isDirectionalLight) o.intensity *= 0.7; });
        for (const [x, h, c] of [[0, 1.7, 0xfff1d6], [-5.8, 1.2, 0xe8f0ff], [5.8, 0.85, 0xffe2c8]]) {
          const s = new THREE.SpotLight(c, 1.6, 0, 0.36, 0.5, 0); s.position.set(x * 0.6, 13, 7); s.target.position.set(x, h, 0.3);          // sans atténuation
          sc.add(s); sc.add(s.target); lit.push(s);
        }
      }
    } catch (e) { console.warn(e); }
    return r;
  };
}

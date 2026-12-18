#!/usr/bin/env node
'use strict';
/* Banc de rendu (refonte R12) : pour chaque (discipline, niveau graphique), une course démarre, l'IA pilote quelques secondes, puis :
   - mesure sur 60 images (update + render, chacune après avoir vidé la file de la carte graphique, hors chronomètre) : appels de dessin de TOUTES les passes (instrumentation WebGL,
     voir docs/OUTILS.md ; renderer.info ne voit que la dernière passe aux niveaux 6-7), triangles dessinés, temps CPU par image (médiane) ;
   - capture « course » (caméra de jeu) et capture « gros plan » (mode photo, trois quarts avant, sans interface).
   - refonte R15 : mémoire de la carte graphique (textures et tampons de rendu créés par le jeu, plus l'image affichée), comptée en
     instrumentant WebGL ; avec --budget, chaque mesure est comparée aux budgets du niveau (docs/plan/04-graphismes.md §4) ;
     --cars=N remplit la grille (les budgets sont donnés pour 30 voitures).
   Usage : node tools/harness/rendu.js --out=dossier [--tag=avant] [--levels=3,4,7] [--discs=gp:road,stock:short,…] [--frames=60] [--noshots] [--budget] [--cars=30]
   Écrit rendu[-tag].json et une ligne par mesure. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', 'rendu'), tag = arg('tag', ''), levels = arg('levels', '3,4,7').split(',').map(Number), frames = +arg('frames', 60), noShots = process.argv.includes('--noshots');
const discs = arg('discs', 'gp:road,stock:short,truck:inter,indy:super,gt:roads,proto:roadl').split(',');
const W = +arg('w', 1280), H = +arg('h', 720), sec = +arg('sec', 8), budget = process.argv.includes('--budget'), ncars = +arg('cars', 0);
/* budgets par niveau (1 à 7) : triangles, appels de dessin, mémoire de la carte graphique (Mo) ; refonte R15, revus après R12 ; finitions : Très haut (5) entre Haut et Hyper */
const BUDGET = [null, [70000, 120, 60], [150000, 140, 100], [300000, 180, 160], [600000, 250, 260], [900000, 300, 330], [1200000, 350, 400], [2500000, 500, 600]];
/* compteur d'appels WebGL, installé avant le jeu */
const GLC = () => {
  const C = (window.__GLC = { calls: 0, tri: 0, inst: 0, tex: 0, rb: 0 });
  for (const P of [window.WebGL2RenderingContext && WebGL2RenderingContext.prototype, window.WebGLRenderingContext && WebGLRenderingContext.prototype].filter(Boolean)) {
    const wrap = (name, f) => { const o = P[name]; if (!o) return; P[name] = function (...a) { C.calls++; f(a); return o.apply(this, a); }; };
    wrap('drawElements', (a) => { if (a[0] === 4) C.tri += a[1] / 3; });
    wrap('drawArrays', (a) => { if (a[0] === 4) C.tri += a[2] / 3; });
    wrap('drawElementsInstanced', (a) => { C.inst++; if (a[0] === 4) C.tri += (a[1] / 3) * a[4]; });
    wrap('drawArraysInstanced', (a) => { C.inst++; if (a[0] === 4) C.tri += (a[2] / 3) * a[3]; });
    /* refonte R15 : mémoire des textures et des tampons de rendu (octets par niveau de détail, rendus à la suppression) */
    const bound = new WeakMap(), TEX = new WeakMap(), RB = new WeakMap();
    const BPP = { 0x8058: 4, 0x8C43: 4, 0x881A: 8, 0x8814: 16, 0x822F: 4, 0x8230: 8, 0x822D: 2, 0x822E: 4, 0x8229: 1, 0x822B: 2, 0x8C3A: 4, 0x81A5: 2, 0x81A6: 4, 0x88F0: 4, 0x8CAC: 4, 0x8CAD: 8, 0x8D48: 1, 0x8051: 3, 0x8C41: 3, 0x8D62: 2, 0x8056: 2, 0x8057: 2, 0x1902: 4, 0x84F9: 4 };
    const comps = { 0x1908: 4, 0x1907: 3, 0x1906: 1, 0x1909: 1, 0x190A: 2, 0x1903: 1, 0x8227: 2 };
    const bpp = (ifmt, type) => BPP[ifmt] || (comps[ifmt] || 4) * (type === 0x1406 ? 4 : type === 0x140B || type === 0x8D61 ? 2 : 1);
    const unitOf = new WeakMap();
    const cur = (gl, target) => { const m = bound.get(gl); if (!m) return null; const t = target >= 0x8515 && target <= 0x851A ? 0x8513 : target; return m.get((unitOf.get(gl) || 0) + ':' + t); };
    const setLevel = (tex, key, bytes) => { if (!tex) return; let e = TEX.get(tex); if (!e) { e = new Map(); TEX.set(tex, e); } C.tex += bytes - (e.get(key) || 0); e.set(key, bytes); };
    const oA = P.activeTexture; if (oA) P.activeTexture = function (u) { unitOf.set(this, u - 0x84C0); return oA.call(this, u); };
    const oB = P.bindTexture; if (oB) P.bindTexture = function (target, tex) { let m = bound.get(this); if (!m) { m = new Map(); bound.set(this, m); } m.set((unitOf.get(this) || 0) + ':' + target, tex); return oB.call(this, target, tex); };
    const oI = P.texImage2D; if (oI) P.texImage2D = function (...a) {
      const [target, level, ifmt] = a; let w, h, type;
      if (a.length >= 8) { w = a[3]; h = a[4]; type = a[7]; } else { const src = a[5] || {}; w = src.videoWidth || src.naturalWidth || src.width || 0; h = src.videoHeight || src.naturalHeight || src.height || 0; type = a[4]; }
      setLevel(cur(this, target), target + ':' + level, w * h * bpp(ifmt, type)); return oI.apply(this, a);
    };
    const oS = P.texStorage2D; if (oS) P.texStorage2D = function (target, levels, ifmt, w, h) { const tex = cur(this, target), faces = target === 0x8513 ? 6 : 1; let b = 0; for (let l = 0, x = w, y = h; l < levels; l++, x = Math.max(1, x >> 1), y = Math.max(1, y >> 1)) b += x * y * bpp(ifmt, 0) * faces; setLevel(tex, 'storage', b); return oS.call(this, target, levels, ifmt, w, h); };
    const oS3 = P.texStorage3D; if (oS3) P.texStorage3D = function (target, levels, ifmt, w, h, d) { const tex = cur(this, target); let b = 0; for (let l = 0, x = w, y = h; l < levels; l++, x = Math.max(1, x >> 1), y = Math.max(1, y >> 1)) b += x * y * d * bpp(ifmt, 0); setLevel(tex, 'storage', b); return oS3.call(this, target, levels, ifmt, w, h, d); };
    const oT3 = P.texImage3D; if (oT3) P.texImage3D = function (...a) { const [target, level, ifmt, w, h, d, , , type] = a; setLevel(cur(this, target), target + ':' + level, w * h * d * bpp(ifmt, type)); return oT3.apply(this, a); };
    const oG = P.generateMipmap; if (oG) P.generateMipmap = function (target) { const tex = cur(this, target), e = tex && TEX.get(tex); if (e) { let b0 = 0; for (const [k, v] of e) if (k.endsWith(':0')) b0 += v; if (b0) setLevel(tex, 'mips', Math.round(b0 / 3)); } return oG.call(this, target); };          // la pyramide ajoute un tiers
    const oD = P.deleteTexture; if (oD) P.deleteTexture = function (tex) { const e = tex && TEX.get(tex); if (e) { for (const v of e.values()) C.tex -= v; TEX.delete(tex); } return oD.call(this, tex); };
    let rbCur = null; const oBR = P.bindRenderbuffer; if (oBR) P.bindRenderbuffer = function (t, rb) { rbCur = rb; return oBR.call(this, t, rb); };
    const rbSet = (b) => { if (!rbCur) return; C.rb += b - (RB.get(rbCur) || 0); RB.set(rbCur, b); };
    const oR = P.renderbufferStorage; if (oR) P.renderbufferStorage = function (t, ifmt, w, h) { rbSet(w * h * bpp(ifmt, 0)); return oR.call(this, t, ifmt, w, h); };
    const oRM = P.renderbufferStorageMultisample; if (oRM) P.renderbufferStorageMultisample = function (t, s, ifmt, w, h) { rbSet(w * h * bpp(ifmt, 0) * Math.max(1, s)); return oRM.call(this, t, s, ifmt, w, h); };
    const oDR = P.deleteRenderbuffer; if (oDR) P.deleteRenderbuffer = function (rb) { if (rb && RB.has(rb)) { C.rb -= RB.get(rb); RB.delete(rb); } return oDR.call(this, rb); };
  }
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await L.browser(), res = [];
  for (const lv of levels) for (const dt of discs) {
    const [disc, tid] = dt.split(':');
    const storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: lv, qv: 4 }, meta: { tuto: 1 } }) };
    const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage, viewport: { width: W, height: H }, init: GLC, timeout: 120000 });
    const st = await page.evaluate(([disc, tid, nc]) => { const G = NASDES.Game; if (nc > 0) { FIELD[tid] = nc; const D = DISC[disc]; if (D && D.field && D.field < nc) D.field = nc; } /* plateau imposé (voir fieldSize, 15c-rules.js) */ G.raceDiscId = disc; G.trackOverride = tid; G.startRace(3); return G.race.state; }, [disc, tid, ncars]);
    const r = await L.sim(page, sec, { drawEvery: 0 });
    const m = await page.evaluate((n) => {
      const G = NASDES.Game, C = window.__GLC, ms = [], calls = [], tri = [], gl = G.renderer.getContext(), px = new Uint8Array(4);
      /* le rendu logiciel prend du retard : sans attente, les images s'empilent, les appels WebGL finissent par bloquer (temps faussés)
         et la page suivante ne se charge plus. On vide la file avant chaque image mesurée, hors chronomètre */
      const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      for (let i = 0; i < 10; i++) { G.update(1 / 60); G.render(); sync(); }          // chauffe (programmes compilés, tampons créés)
      for (let i = 0; i < n; i++) { sync(); const c0 = C.calls, t0 = C.tri, a = performance.now(); G.update(1 / 60); G.render(); ms.push(performance.now() - a); calls.push(C.calls - c0); tri.push(C.tri - t0); }
      sync();
      const med = (v) => { const s = v.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
      const cv = G.renderer.domElement, aa = G.renderer.getContextAttributes ? G.renderer.getContextAttributes().antialias : true, scr = cv.width * cv.height * 4 * (aa ? 4 + 1 : 2) + cv.width * cv.height * 4;          // image affichée : couleur suréchantillonnée (4 échantillons) + résolue + profondeur
      const p95 = (v) => { const s = v.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * 0.95))]; };
      return { ms: +med(ms).toFixed(2), calls: med(calls), callsP95: p95(calls), callsMax: Math.max(...calls), spikes: calls.filter((c) => c > med(calls) * 1.5).length, tri: Math.round(med(tri)), lvl: G.profile.opt.quality, body: G.player.kind, cars: G.cars.filter((c) => !c.absent).length,
        texMo: +(C.tex / 1048576).toFixed(1), rbMo: +(C.rb / 1048576).toFixed(1), scrMo: +(scr / 1048576).toFixed(1), gpuMo: +((C.tex + C.rb + scr) / 1048576).toFixed(1), aniso: typeof AnisoTex !== 'undefined' ? AnisoTex.n : null, px: cv.width + '×' + cv.height };
    }, frames);
    const base = disc + '-L' + lv + (tag ? '-' + tag : '');
    if (!noShots) {
      await page.evaluate(() => NASDES.Game.render()); await page.screenshot({ path: path.join(out, base + '-course.jpg'), type: 'jpeg', quality: 85 });
      await page.evaluate(() => { const G = NASDES.Game, c = G.player; Photo.begin(c); const ph = document.getElementById('photo'); if (ph) ph.style.visibility = 'hidden'; Photo.yaw = c.th + 0.75; Photo.pitch = 0.16; Photo.dist = c.kind === 'truck' ? 7.5 : 6; G.render(); });
      await page.waitForTimeout(100); await page.evaluate(() => NASDES.Game.render());
      await page.screenshot({ path: path.join(out, base + '-gros-plan.jpg'), type: 'jpeg', quality: 88 });
    }
    const row = Object.assign({ disc, track: tid, level: lv, start: st, errors: errs.length, err0: errs[0] || r.err || '' }, m);
    if (budget && BUDGET[lv]) { const [bt, bc, bm] = BUDGET[lv]; row.budget = { tri: bt, calls: bc, gpuMo: bm }; row.inBudget = m.tri <= bt && m.callsMax <= bc && m.gpuMo <= bm; row.over = [m.tri > bt ? 'triangles' : '', m.callsMax > bc ? 'appels' : '', m.gpuMo > bm ? 'mémoire' : ''].filter(Boolean); }
    res.push(row);
    console.log(disc.padEnd(6), tid.padEnd(7), 'L' + lv, 'appels ' + String(m.calls).padStart(4) + ' (max ' + m.callsMax + ')', 'triangles ' + String(m.tri).padStart(8), 'CPU ' + m.ms + ' ms', 'mémoire GPU ' + m.gpuMo + ' Mo (textures ' + m.texMo + ', tampons ' + m.rbMo + ', écran ' + m.scrMo + ')', 'aniso ' + m.aniso, m.cars + ' voitures', m.body, row.budget ? (row.inBudget ? 'DANS LE BUDGET' : 'HORS BUDGET : ' + row.over.join(', ')) : '', errs.length ? 'ERREURS ' + errs[0] : '', r.err || '');
    await ctx.close();
  }
  fs.writeFileSync(path.join(out, 'rendu' + (tag ? '-' + tag : '') + '.json'), JSON.stringify(res, null, 1));
  await br.close(); L.close();
})().catch((e) => { console.error(e); process.exit(1); });

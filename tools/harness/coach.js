#!/usr/bin/env node
'use strict';
/* Coach de pilotage (js/15zzze-coach.js) : les conseils de l'écran des résultats disent-ils vrai ?
   A. virages numérotés : au moins deux par circuit, dans l'ordre du tour, « virages 1-2 » et « 3-4 » sur un ovale simple ;
   B. seul en piste, un pilote simulé propre, puis le même avec une faute voulue dans un seul virage (freine trop tôt, reste lent, remet
      les gaz trop tard), dans les virages à vrai freinage de deux circuits : le premier conseil doit nommer ce virage et cette faute ;
   C. une vraie course ; une faute faite une seule fois n'est pas un conseil ; trop peu de tours, sortie de piste, ton propre meilleur tour comme référence ;
   D. écran des résultats sur ordinateur et téléphone (debout, couché), en français et en anglais : carte visible, rien ne déborde, un appui ouvre
      la télémétrie sur le virage ; aucune carte au derby.
   Usage : node tools/harness/coach.js [--parts=gp,kart,course,debout,couche,anglais] [--out=dossier] */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const OUT = arg('out', ''); if (OUT) fs.mkdirSync(OUT, { recursive: true });
const fails = [], ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) fails.push(m); };
const SAVE = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { qualy: 0, tvintro: 0 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) };
const same = (a, b) => a === b || (b === 'slow' && a === 'lift');          // « Tu ralentis trop » : la même faute, dans un virage qui se prend presque à fond
const PC = { width: 1280, height: 720 };
/* une course : le joueur est conduit par l'IA, sans la marque du pilote automatique (ses tours comptent), avec une faute au besoin */
async function race(page, o) {
  /* départ et course d'un seul trait : entre deux appels, la boucle d'affichage du jeu ferait avancer la voiture de quelques images de plus, selon
     la vitesse de la machine ; les tours changeaient d'un essai à l'autre, et un virage à peine freiné entrait ou non dans la liste des fautes */
  const err = await page.evaluate((o) => {
    const G = NASDES.Game; if (Telem.open) Telem.hide(); G.hideTitle(); G.endSpecial(); G.setMode('quick'); if (o.phys != null) G.profile.opt.phys = o.phys; if (o.solo) G.profile.opt.vif = 0;          // tours comparés un à un : le circuit ne bouge pas entre deux
    G.trackOverride = o.track; G.raceDiscId = o.disc;
    G.startRace(o.seed || 5); G.race.laps = o.laps || 5; G.race.state = 'menu'; G.beginRace(); if (typeof Tele !== 'undefined') Tele.skip();
    const p = G.player; if (o.solo) for (const c of G.cars) if (c !== p) { c.gone = c.out = c.absent = true; c.group.visible = false; }
    AI.make(p, G.rng, 0, false);
    p.ctrl = G.playerCtrl = (c, dt) => {
      if (!c.ai) AI.make(c, G.rng, c.pj.lat, false); AI.control(c, dt, G); if (o.solo) c.tire = 0;          // seul en piste : gomme neuve à chaque tour, seule la faute change
      const n = c.lapNo - 2, F = o.plan ? (n >= 0 && n % 3 ? o.plan[Math.floor(n / 3)] : null) : o.fault; if (!F || G.race.state !== 'green') return;
      const q = Coach.corners()[F.i], s = Track.wrap(c.dist), v = Math.abs(c.vf);
      if (F.k === 'early' && s > F.brk - (F.vmin > 30 ? 80 : 45) && s < q.s0 + 10 && v > F.vmin) { c.thr = 0; c.brk = 0.7; }
      if (F.k === 'slow' && s > q.s0 && s < q.s1 && v > F.vmin * 0.8) { c.thr = 0; c.brk = 0.5; }
      if (F.k === 'exit' && s > q.s && s < q.s1 + 60) { if (v > F.vmin) c.thr = 0; else c.thr = Math.min(c.thr, 0.4); }
    };
    try { for (let i = 0; i < 60 * 1800 && !p.finished && G.race.state !== 'finished'; i++) G.update(1 / 60); for (let i = 0; i < 60; i++) G.update(1 / 60); } catch (e) { return String(e && e.stack || e).split('\n').slice(0, 4).join(' | '); }
    return '';
  }, o);
  if (err) ok(false, 'course ' + o.disc + ' : ' + err);
  return page.evaluate(() => { const A = Coach.analyse(), p = NASDES.Game.player; return { few: A.few, own: A.own, who: A.who, out: p.out, laps: Telem.laps.map((l) => l.t.toFixed(2) + (l.yel ? 'J' : '') + (l.pit ? 'S' : '') + (l.auto ? 'A' : '')).join(' '), rival: Telem.rival && +Telem.rival.t.toFixed(2),
    tips: A.tips.map((t) => ({ k: t.k, lab: t.c && t.c.lab, loss: +(t.loss || 0).toFixed(2), v: +(t.v || 0).toFixed(1) })), txt: (() => { const d = document.createElement('div'); d.innerHTML = Coach.html(NASDES.Game, A); return [...d.querySelectorAll('.chr b,p')].map((x) => x.textContent).join(' | '); })() }; });
}
/* où et à quelle vitesse la voiture freine d'habitude (freins relevés par la télémétrie), pour placer la faute */
const spots = (page) => page.evaluate(() => {
  const b = Telem.bestOf(), N = Telem.N, L = Track.total; if (!b) return [];
  return Coach.corners().map((c, i) => { const a = Math.floor(c.s0 / L * N), e = Math.min(N - 1, Math.ceil(c.s1 / L * N)); let v = 1e9, bk = -1; for (let j = a; j <= e; j++) v = Math.min(v, b.tr.spd[j]); const lo = i ? Math.ceil(Coach.corners()[i - 1].s1 / L * N) : 0; for (let j = a + 2; j > a - 40 && j >= lo; j--) if (b.tr.brk[j] > 0.2) bk = j; else if (bk >= 0 && (bk - j) * L / N > 30) break;          // frein relâché un instant : même freinage
   
    return { i, lab: c.lab, vmin: v, brk: bk * L / N, has: bk >= 0, s0: c.s0, prev: i ? Coach.corners()[i - 1].s1 : 0, next: i < Coach.corners().length - 1 ? Coach.corners()[i + 1].s0 : L + Coach.corners()[0].s0, s1: c.s1 }; });
});
async function screen(page, name) {
  await page.evaluate(() => { const G = NASDES.Game; for (let i = 0; i < 60 * 25 && !document.getElementById('results').classList.contains('on'); i++) { G.update(1 / 60); } if (Podium.on) Podium.end(); G.drawResults(); });
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => {
    const c = document.querySelector('#resGains .coach'); if (!c) return { on: document.getElementById('results').classList.contains('on') };
    const b = c.getBoundingClientRect(), g = document.getElementById('resGains'), col = document.querySelector('#results .cols').getBoundingClientRect();
    const wide = [...c.querySelectorAll('*')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && (q.right > b.right + 1 || q.left < b.left - 1); }).length;
    return { on: true, card: true, first: (() => { const t = c.querySelector('.chr,p').getBoundingClientRect(); return t.top >= col.top - 1 && t.bottom <= col.bottom + 1; })(), wide, scrollX: g.scrollWidth - g.clientWidth, right: b.right <= innerWidth && b.left >= 0, w: Math.round(b.width), txt: c.innerText };
  });
  ok(r.card, name + ' : la carte du coach est sur l\'écran des résultats');
  if (r.card) { ok(r.first, name + ' : le premier conseil se voit sans défiler'); ok(!r.wide && r.right && r.scrollX <= 1, name + ' : rien ne déborde (' + r.wide + ', ' + r.scrollX + ' px, largeur ' + r.w + ')'); }
  if (OUT) await page.screenshot({ path: path.join(OUT, name.replace(/[^a-z0-9]+/gi, '-') + '.png') });
  return r;
}
/* A · numéros des virages */
async function partA(page) {
  const A = await page.evaluate(() => { const id0 = Track.id, out = TRACK_ORDER.map((id) => { Track.configure(TRACKS[id]); const C = Coach.corners(); return { id, n: C.length, ord: C.every((c, i) => c.s1 >= c.s0 && (!i || c.s0 > C[i - 1].s1)), lab: C.map((c) => c.lab).join(' ') }; }); Track.configure(TRACKS[id0] || TRACKS.inter); return out; });
  const badA = A.filter((x) => !(x.n >= 2) || !x.ord); ok(!badA.length, 'A. virages numérotés dans l\'ordre sur ' + A.length + ' circuits' + (badA.length ? ' : ' + JSON.stringify(badA) : ''));
  const inter = A.find((x) => x.id === 'inter'); ok(inter && inter.lab === '1-2 3-4', 'A. ovale : virages ' + (inter && inter.lab));
}
/* le kart est jugé en Réaliste : en Facile, il ne freine presque nulle part (docs/CONCEPTION.md) */
/* B · fautes voulues : la voiture seule en piste (pas de trafic), un tour propre puis deux tours par faute ; le coach ne voit que ces trois tours */
async function partB(br, D) {
  const { page, errs, ctx } = await L.open(br, 'fixedres=1&seed=1', { storage: SAVE, viewport: { width: 320, height: 180 } }); await page.waitForTimeout(500);
  await race(page, Object.assign({ solo: true, laps: 3 }, D)); 
  /* la faute « freine trop tôt » commence 45 à 80 m avant le freinage (voir race) : si ce point tombe dans le virage d'avant, c'est là que le temps se perd,
     et le coach a raison de nommer l'autre virage (5 et 6 du circuit routier, à 4 m l'un de l'autre) ; de même si le virage suivant commence aussitôt : le temps s'y perd autant */
  const S = (await spots(page)).filter((x) => x.has && x.brk > 60 && x.brk < x.s0 + 40 && x.brk - (x.vmin > 30 ? 80 : 45) > x.prev && x.next - x.s1 > 30);
  ok(S.length >= (D.min || 1), 'B. ' + D.disc + ' : ' + S.length + ' virages avec un vrai freinage'); const plan = [];
  for (const x of new Set([S[0], S[S.length >> 1], S[S.length - 1]])) for (const k of ['early', 'slow', 'exit']) plan.push({ k, i: x.i, brk: x.brk, vmin: x.vmin, lab: x.lab });
  await race(page, Object.assign({ solo: true, laps: 2 + 3 * plan.length, plan }, D));
  const R = await page.evaluate((plan) => {
    const laps = Telem.laps, keep = laps.slice(), by = (n) => keep.find((l) => l.n === n), run = (a) => { laps.length = 0; laps.push(...a); return Coach.analyse(); };
    const out = { all: keep.map((l) => l.t.toFixed(2)).join(' '), clean: run(plan.map((f, i) => by(2 + 3 * i))).tips.map((t) => t.k + (t.c ? '@' + t.c.lab : '')), f: plan.map((f, i) => { const A = run([by(2 + 3 * i), by(3 + 3 * i), by(4 + 3 * i)]); return { few: A.few, own: A.own, t: A.tips.map((t) => ({ k: t.k, lab: t.c && t.c.lab, loss: +t.loss.toFixed(2), v: +t.v.toFixed(1) })) }; }) };
    laps.length = 0; laps.push(...keep); return out;
  }, plan);
  console.log('      ' + D.disc + ', tours : ' + R.all);
  ok(!R.clean.length, 'B. ' + D.disc + ' : tours propres, aucun conseil inventé (' + R.clean + ')');
  R.f.forEach((A, i) => { const f = plan[i], t = A.t[0]; ok(A.own && t && same(t.k, f.k) && t.lab === f.lab, 'B. ' + D.disc + ', faute « ' + f.k + ' » au virage ' + f.lab + ' → ' + (A.t.map((q) => q.k + ' au ' + q.lab + ' (' + q.loss + ' s, ' + q.v + ')').join(', ') || 'rien')); });
  ok(!errs.length, 'B. ' + D.disc + ' : aucune erreur de page' + (errs.length ? ' : ' + errs[0] : '')); await ctx.close();
}
/* C et D · vraie course dans le peloton sur ordinateur ; cas limites sur ses tours */
async function partC(br) {
  const { page, errs, ctx } = await L.open(br, 'fixedres=1&seed=1', { storage: SAVE, viewport: PC, dpr: 2 }); await page.waitForTimeout(500);
  await partA(page);
  const r = await race(page, { disc: 'gp', track: 'road', laps: 4, fault: { k: 'slow', i: 0, vmin: 50 } }), x = { i: 0 }; console.log('      ' + JSON.stringify(r));
  ok(!r.few && !r.own && r.tips.some((t) => t.lab === '1'), 'C. en course, face au plus rapide (' + r.who + ') : le virage 1 est signalé');
  const s = await screen(page, 'ordinateur'); ok(/Tu .* au virage 1/.test(s.txt || ''), 'D. phrase affichée : ' + String(s.txt).split('\n').slice(0, 12).join(' / '));
  await page.evaluate(() => document.querySelector('#resGains .chr[data-ct]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'mouse' }))); await page.waitForTimeout(200);
  ok(await page.evaluate(() => Telem.open), 'D. un appui sur le conseil ouvre la télémétrie'); if (OUT) await page.screenshot({ path: path.join(OUT, 'telemetrie.png') });
  await page.evaluate(() => Telem.hide());
  /* C, sur les tours de cette course : traces fabriquées à partir du meilleur tour */
  const C = await page.evaluate((i) => {
    const N = Telem.N, L = Track.total, laps = Telem.laps, keep = laps.slice(), riv = Telem.rival, b = Telem.bestOf(), c = Coach.corners()[i], out = {};
    const mk = (n, slow, off) => { const gr = 1, spd = Float32Array.from(b.tr.spd); let add = 0; if (slow) for (let j = Math.floor(c.s0 / L * N); j <= Math.ceil(c.s1 / L * N); j++) { const v = spd[j]; spd[j] = v * 0.7; add += L / N / spd[j] - L / N / v; } const o = new Uint8Array(N); if (off) o[Math.round(c.s / L * N)] = 1; return { n, t: b.t + add, yel: false, pit: false, auto: false, gr, tr: { spd, off: o } }; };
    const put = (a) => { laps.length = 0; laps.push(...a); const A = Coach.analyse(); return { few: A.few, k: A.tips.map((t) => t.k + (t.c ? ':' + t.c.lab : '')) }; };
    out.lab = c.lab; riv.t += 1000;          // l'adversaire n'est plus une référence : ton meilleur tour le devient
    out.once = put([mk(2), mk(3), mk(4, 1), mk(5), mk(6)]); out.often = put([mk(2), mk(3, 1), mk(4, 1), mk(5, 1)]); out.off = put([mk(2), mk(3, 0, 1), mk(4, 0, 1), mk(5)]); out.one = put([mk(2)]); out.worn = put([mk(2), mk(3), Object.assign(mk(4, 1), { gr: 0.9 }), Object.assign(mk(5, 1), { gr: 0.88 }), Object.assign(mk(6, 1), { gr: 0.86 })]);
    out.auto = put([Object.assign(mk(2), { auto: true }), Object.assign(mk(3), { auto: true })]); laps.length = 0; laps.push(...keep); riv.t -= 1000; return out;
  }, x.i);
  ok(!C.once.few && !C.once.k.length, 'C. une faute isolée ne donne pas de conseil (' + C.once.k + ')'); ok(C.often.k[0] === 'slow:' + C.lab, 'C. répétée, elle est signalée face à ton meilleur tour (' + C.often.k + ')');
  ok(C.off.k[0] === 'off:' + C.lab, 'C. sorties de piste signalées (' + C.off.k + ')'); ok(!C.worn.k.length, 'C. plus lent avec des pneus finis : pas une faute (' + C.worn.k + ')'); ok(C.one.few && C.auto.few, 'C. un seul tour, ou pilote automatique : pas de conseil inventé');
  const der = await race(page, { disc: 'derby', track: 'eight' }); void der; await page.evaluate(() => NASDES.Game.drawResults()); ok(!(await page.$('#resGains .coach')), 'D. derby : pas de carte');
  ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs[0] : ''));
  await ctx.close();
}
/* D · téléphones */
const PHONES = [['telephone debout', { width: 390, height: 844 }, 'fr-FR'], ['telephone couche', { width: 844, height: 390 }, 'fr-FR'], ['petit telephone anglais', { width: 667, height: 375 }, 'en-US']];
async function partD(br, [name, viewport, locale]) {
    const o = await L.open(br, 'fixedres=1&seed=1', { storage: SAVE, viewport, locale, touch: true, mobile: true, dpr: 2 }); await o.page.waitForTimeout(500);
    await race(o.page, { disc: 'gp', track: 'road', laps: 4, fault: { k: 'slow', i: 0, vmin: 22 } });
    const s = await screen(o.page, name); ok(/virage 1|turn 1/.test(s.txt || ''), 'D. ' + name + ' : ' + String(s.txt).split('\n').slice(-9).join(' / '));
    if (viewport.width > viewport.height) {          // debout, le jeu demande de tourner le téléphone (#rotHint) : la carte est prête dessous, on ne touche pas
      const b = await o.page.evaluate(() => { const q = document.querySelector('#resGains .chr[data-ct] b').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }); await o.page.touchscreen.tap(b[0], b[1]);          // vrai toucher (page.tap attend une image immobile, trop long en rendu logiciel)
      await o.page.waitForTimeout(200); ok(await o.page.evaluate(() => Telem.open), 'D. ' + name + ' : toucher un conseil ouvre la télémétrie'); }
    if (locale === 'en-US') { const m = await o.page.evaluate(() => [...(I18N.missing || [])].filter((x) => /virage|frein|tour/.test(x)).slice(0, 5)); ok(!m.length, 'D. anglais sans texte manquant ' + m.join(' ; ')); }
    ok(!o.errs.length, name + ' : aucune erreur de page' + (o.errs.length ? ' : ' + o.errs[0] : '')); await o.ctx.close();
  }
(async () => {
  const br = await L.browser();
  const jobs = { gp: () => partB(br, { disc: 'gp', track: 'road', min: 2 }), kart: () => partB(br, { disc: 'kart', track: 'kart1', phys: 1, min: 2 }), course: () => partC(br), debout: () => partD(br, PHONES[0]), couche: () => partD(br, PHONES[1]), anglais: () => partD(br, PHONES[2]) };
  const q = arg('parts', Object.keys(jobs).join(',')).split(','), work = async () => { while (q.length) await jobs[q.shift()](); }; await Promise.all([work(), work()]);          // deux pages à la fois : à trois, un chargement restait figé sur GitHub, où un autre banc tourne à côté
  await br.close(); L.close();
  console.log(fails.length ? fails.length + ' ÉCHEC(S)' : 'TOUT PASSE'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

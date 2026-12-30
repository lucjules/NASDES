'use strict';
/* =====================================================================
   COACH DE PILOTAGE
   Après la course, quelques conseils en clair sur l'écran des résultats (« Tu freines trop tôt au virage 3 »).
   Rien de neuf n'est mesuré : le coach relit les tours du joueur gardés par la télémétrie (Telem, 15u-ui3.js).
   - Référence : le meilleur tour d'un adversaire de ta classe s'il est plus rapide que le tien ; sinon ton propre meilleur tour.
   - Virage par virage : début du freinage, vitesse au plus lent, vitesse en sortie, temps perdu.
   - Un défaut n'est signalé que s'il revient dans plus de la moitié de tes tours : une erreur isolée, ou un tour gêné par le trafic, n'est pas un conseil.
   - Tours ignorés : drapeau jaune, arrêt au stand, pilote automatique, départ (tour 1), tour gâché (12 % plus lent que ton meilleur), pneus bien plus usés que pour la référence.
   Aucun effet sur la course ni sur ses tirages.
   ===================================================================== */
const Coach = (() => {
  const MIN_LOSS = 0.05, MAX_TIPS = 3;          // secondes perdues par tour sous lesquelles on ne dit rien ; nombre de conseils
  const med = (a) => { const b = a.slice().sort((x, y) => x - y), n = b.length; return n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2; };

  /* ---------- virages numérotés depuis la ligne d'arrivée ---------- */
  let cDef = null, cLen = 0, cList = [];
  /* un virage : arcs du même côté, séparés par moins de 25 m, 18° au moins. Sur un ovale, un demi-tour compte pour deux (« virages 1-2 ») */
  function corners() {
    if (cDef === Track.def && cLen === Track.total) return cList;
    cDef = Track.def; cLen = Track.total; cList = [];
    const n = Math.round(cLen / 2), h = cLen / n, raw = [];
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) * h, k = Track.curvAt(s), d = Math.sign(k); if (!d) continue;
      const q = raw[raw.length - 1];
      if (q && q.d === d && s - q.s1 < 25) { q.s1 = s; q.a += Math.abs(k) * h; } else raw.push({ d, s0: s, s1: s, a: Math.abs(k) * h });
    }
    const pairs = Line.ovalish(); let num = 0;
    for (const q of raw) {
      if (q.a < 18 * Math.PI / 180) continue;
      const two = pairs && q.a > 150 * Math.PI / 180; num++;
      cList.push({ d: q.d, s0: q.s0, s1: q.s1, s: (q.s0 + q.s1) / 2, two, lab: two ? num + '-' + (num + 1) : String(num) }); if (two) num++;
    }
    return cList;
  }

  /* ---------- lecture d'un tour dans un virage ---------- */
  /* spd : vitesses par tranche de ds mètres (Telem). Rend le début du freinage (m), la vitesse au plus lent et la baisse de vitesse (m/s) */
  function read(spd, c, prev) {
    const N = spd.length, ds = Track.total / N, at = (i) => spd[((i % N) + N) % N];
    const a = Math.floor(c.s0 / ds), b = Math.ceil(c.s1 / ds); let m = a; for (let i = a; i <= b; i++) if (at(i) < at(m)) m = i;
    const from = Math.floor(Math.max(prev, c.s0 - 600) / ds); let pk = m;
    for (let i = m - 1; i >= from; i--) { if (at(i) > at(pk)) pk = i; else if (at(i) < at(pk) - 3) break; }          // on remonte jusqu'à la pointe avant le virage, sans passer dans le virage d'avant
    const top = at(pk), drop = top - at(m), lim = top - Math.max(0.8, 0.025 * top); let brk = null;
    if (drop > Math.max(1.5, 0.05 * top)) for (let i = pk; i < m; i++) if (at(i + 1) <= lim) { brk = (i + 0.5 + (at(i) - lim) / Math.max(1e-6, at(i) - at(i + 1))) * ds; break; }
    return { min: at(m), im: m * ds, drop, top, brk };
  }
  const time = (spd, s0, s1) => { const N = spd.length, ds = Track.total / N; let t = 0; for (let i = Math.floor(s0 / ds); i < s1 / ds; i++) t += ds / Math.max(1, spd[((i % N) + N) % N]); return t; };
  /* un tour comparé à la référence dans un virage : temps perdu et défaut principal */
  function compare(spd, ref, C, k) {
    const c = C[k], L = Track.total, prev = k ? C[k - 1].s1 : C[C.length - 1].s1 - L, next = k < C.length - 1 ? C[k + 1].s0 : C[0].s0 + L;
    const A = read(spd, c, prev), B = read(ref, c, prev), end = Math.max(c.s1, Math.min(next, c.s1 + 100));
    const start = Math.max(prev, Math.min(A.brk == null ? c.s0 : A.brk, B.brk == null ? c.s0 : B.brk) - 10);
    const N = ref.length, ix = (s) => ((Math.floor(s / L * N) % N) + N) % N, lost = (a, b) => time(spd, a, b) - time(ref, a, b);
    const V = Math.max(1, 0.025 * B.min), r = { loss: lost(start, end), early: 0, slow: B.min - A.min, out: end - c.s1 > 40 ? ref[ix(end)] - spd[ix(end)] : 0, kind: '', from: -1 };
    if (A.brk != null && B.brk != null) r.early = B.brk - A.brk;
    const dv = ref[ix(prev)] - spd[ix(prev)]; if (k && (c.s0 - prev < 100 || (A.brk == null && B.brk == null)) && dv > V && r.slow <= 1.05 * dv) { r.from = dv; return r; }          // déjà plus lent en sortant du virage d'avant, tout proche ou sans freinage entre les deux : c'est là-bas que le temps se perd
    if (B.drop < 0.05 * B.top && A.drop > B.drop + 2.5) r.kind = 'lift';
    else if (r.early >= 8 && (r.slow <= V || lost(start, c.s0) >= 0.35 * r.loss)) r.kind = 'early';
    else if (r.early <= -8 && (r.slow > V || r.out > V)) r.kind = 'late';
    else if (r.out > V && r.slow <= 2 * V && lost(B.im, end) >= 0.6 * r.loss) r.kind = 'exit';
    else if (r.slow > V) r.kind = 'slow';
    return r;
  }
  /* un tour entier ; dans un enchaînement, le temps perdu à cause du virage d'avant lui est rendu */
  function lapVs(spd, ref, C) {
    const R = C.map((c, k) => compare(spd, ref, C, k));
    for (let k = C.length - 1; k > 0; k--) { const r = R[k], q = R[k - 1]; if (r.from < 0) continue; q.loss += r.loss; r.loss = 0; if (!q.kind) { q.kind = q.slow > r.from / 2 ? 'slow' : 'exit'; q.out = Math.max(q.out, r.from); } }
    return R;
  }

  /* ---------- bilan de la course ---------- */
  function analyse() {
    const all = Telem.laps.filter((l) => l.tr && !l.auto), clean = all.filter((l) => !l.yel && !l.pit), run = clean.some((l) => l.n > 1) ? clean.filter((l) => l.n > 1) : clean;
    if (!run.length) return { few: true, tips: [] };
    const best = run.reduce((a, l) => (l.t < a.t ? l : a)), rv = Telem.rival, own = !(rv && rv.t < best.t), ref = own ? best : rv;
    const ok = run.filter((l) => l.t <= best.t * 1.12 && l !== ref); if (!ok.length) return { few: true, tips: [] };
    /* pneus usés : un tour lent parce que la gomme est finie n'est pas une faute de pilotage. On garde les tours où l'adhérence valait celle de la référence */
    const same = ok.filter((l) => l.gr >= ref.gr - 0.015), laps = same.length ? same : [ok.reduce((a, l) => (l.gr > a.gr ? l : a))];
    const C = corners(), half = laps.length / 2, V = laps.map((l) => lapVs(l.tr.spd, ref.tr.spd, C)), tips = []; let strong = null;
    C.forEach((c, k) => {
      const R = laps.map((l, i) => Object.assign(V[i][k], { n: l.n })), loss = med(R.map((r) => r.loss));
      const N = Telem.N, out = all.filter((l) => { for (let i = Math.floor(c.s0 / Track.total * N), e = Math.min(N - 1, Math.ceil((c.s1 + 40) / Track.total * N)); i <= e; i++) if (l.tr.off[i]) return true; return false; });
      if (out.length >= 2 && out.length >= all.length * 0.3) { tips.push({ k: 'off', c, loss: Math.max(loss, 0), v: out.length, n: out[0].n }); return; }
      if (loss <= -MIN_LOSS && !own && (!strong || loss < strong.loss)) strong = { c, loss };
      if (loss < MIN_LOSS) return;
      const by = {}; for (const r of R) if (r.kind && r.loss > 0) (by[r.kind] = by[r.kind] || []).push(r);
      const kind = Object.keys(by).sort((a, b) => by[b].length - by[a].length)[0]; if (!kind || by[kind].length <= half) return;
      const S = by[kind], v = med(S.map((r) => (kind === 'early' ? r.early : kind === 'late' ? -r.early : kind === 'exit' ? r.out : r.slow)));
      const typ = S.reduce((a, r) => (Math.abs(r.loss - loss) < Math.abs(a.loss - loss) ? r : a));          // le tour le plus représentatif : celui que la télémétrie ouvrira
      tips.push({ k: kind, c, loss, v, n: typ.n });
    });
    tips.sort((a, b) => (b.k === 'off') - (a.k === 'off') || b.loss - a.loss);
    const gap = med(laps.concat(own ? [ref] : []).map((l) => l.t)) - best.t;
    if (laps.length >= 3 && gap > 0.015 * best.t) tips.splice(MAX_TIPS - 1, 0, { k: 'uneven', v: gap });
    return { few: false, own, who: own ? '' : ref.who, tips: tips.slice(0, MAX_TIPS), strong };
  }

  /* ---------- phrases ---------- */
  const dec = (v, n) => { const s = v.toFixed(n); return I18N.lang === 'en' ? s : s.replace('.', ','); };
  const where = (c) => T(c.two ? 'aux virages {n}' : 'au virage {n}', { n: c.lab });
  const TXT = {
    early: ['Tu freines trop tôt {c}.', 'Environ {m} m plus tôt que {r} : retarde ton freinage petit à petit.'],
    late: ['Tu freines trop tard {c}.', 'Environ {m} m plus tard que {r}, et tu y perds de la vitesse : freine un peu avant pour mieux ressortir.'],
    slow: ['Tu passes trop lentement {c}.', 'Au plus lent, {v} de moins que {r} : relâche le frein plus tôt et garde de l\'élan.'],
    exit: ['Tu accélères trop tard {c}.', 'En sortie, {v} de moins que {r} : remets les gaz dès que la voiture se redresse.'],
    lift: ['Tu ralentis trop {c}.', 'Ce passage se prend presque à fond : garde les gaz.'],
    off: ['Tu sors de la piste {c}.', 'C\'est arrivé dans {k} tours : entre un peu moins vite et garde les roues sur la piste.'],
    uneven: ['Tes tours sont irréguliers.', 'Ton tour habituel est {t} s plus lent que ton meilleur : cherche d\'abord à refaire le même tour.']
  };
  function say(t, A, G) {
    const r = A.own ? T('dans ton meilleur tour') : A.who, X = TXT[t.k], mph = G.profile.opt.units;
    const p = { c: t.c ? where(t.c) : '', r, m: Math.max(5, Math.round((t.v || 0) / 5) * 5), v: Math.max(1, Math.round((t.v || 0) * (mph ? 2.23694 : 3.6))) + ' ' + (mph ? 'mph' : 'km/h'), k: t.v, t: dec(t.v || 0, 1) };
    return [T(X[0], p), T(X[1], p)];
  }

  /* ---------- carte des résultats ---------- */
  function plan(A) {          // petit plan du circuit : les virages des conseils en jaune, les autres numérotés en gris
    const P = [], n = 90; for (let i = 0; i < n; i++) { const f = Track.frame(i / n * Track.total, {}); P.push([f.x, f.z]); }
    const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0, h = Math.max(...zs) - z0, k = Math.min(94 / w, 74 / h), X = (x) => 60 + (x - x0 - w / 2) * k, Z = (z) => 50 + (z - z0 - h / 2) * k;
    const hot = new Set(A.tips.map((t) => t.c).filter(Boolean));
    const lab = corners().slice().sort((a, b) => hot.has(a) - hot.has(b)).map((c) => {
      const f = Track.frame(c.s, {}), on = hot.has(c), o = -c.d * (on ? 9 : 7), x = clamp(X(f.x) + f.lx * o, 8, 112).toFixed(1), y = clamp(Z(f.z) + f.lz * o, 8, 92).toFixed(1);
      return (on ? '<circle cx="' + x + '" cy="' + y + '" r="' + (c.two ? 8.5 : 6.5) + '"/>' : '') + '<text' + (on ? ' class="on"' : '') + ' x="' + x + '" y="' + y + '">' + c.lab + '</text>';
    }).join('');
    return '<svg viewBox="0 0 120 100" aria-hidden="true"><polygon points="' + P.map((p) => X(p[0]).toFixed(1) + ',' + Z(p[1]).toFixed(1)).join(' ') + '"/>' + lab + '</svg>';
  }
  function html(G, A) {
    let h = '<small>' + T('COACH DE PILOTAGE') + '</small>';
    if (A.few) return h + '<p>' + T('Boucle deux tours complets, sans drapeau jaune ni arrêt au stand, et je te dirai où gagner du temps.') + '</p>';
    if (!A.tips.length) h += '<p>' + (A.own ? T('Rien à corriger : tu répètes ton meilleur tour dans tous les virages.') : T('Rien à corriger dans les virages : tu tiens le rythme de {r}.', { r: escH(A.who) })) + '</p>';
    else {
      h += '<div class="chb">' + plan(A) + '<div class="chl">' + A.tips.map((t, i) => { const s = say(t, A, G), go = t.c;
        return '<div class="chr"' + (go ? ' role="button" data-ct="' + i + '"' : '') + '><b>' + escH(s[0]) + (t.loss >= MIN_LOSS ? ' <em>' + T('{t} s par tour', { t: '−' + dec(t.loss, 2) }) + '</em>' : '') + '</b><span>' + escH(s[1]) + '</span></div>'; }).join('') + '</div></div>';
    }
    if (A.strong) h += '<p class="ok">' + escH(T('Point fort : tu gagnes {t} s sur {r} {c}.', { t: dec(-A.strong.loss, 2), r: A.who, c: where(A.strong.c) })) + '</p>';
    return h;
  }
  /* bilan gardé tant que les tours du joueur ne changent pas : les adversaires qui finissent après lui ne font pas bouger les conseils */
  let memo = null;
  function result() { const L = Telem.laps, n = L.length; if (!memo || memo.L !== L || memo.n !== n) memo = { L, n, A: analyse() }; return memo.A; }
  return { corners, lapVs, analyse, result, html, get tips() { return result().tips; } };
})();

{
  const G = Game;
  G.resCoach = function () {          // appelé par Game.drawResults, sous le pilote du jour
    const rg = $('resGains'); if (!rg) return; let b = rg.querySelector('.coach');
    if (this.scoreRace() || Duo.on || !Telem.N || (this.report && this.report.sim) || (this.qm && (this.qm.top || this.qm.duel)) || (this.special && MODE2[this.special.id] && MODE2[this.special.id].custom)) { if (b) b.remove(); return; }          // drift, derby (pas de chrono) écran partagé (deux pilotes) et course simulée : pas de conseils
    const h = Coach.html(this, Coach.result());
    if (!b) { const d = rg.querySelector('.dod'); if (d) d.insertAdjacentHTML('afterend', '<div class="coach"></div>'); else rg.insertAdjacentHTML('afterbegin', '<div class="coach"></div>'); b = rg.querySelector('.coach'); }
    if (b._h !== h) { b._h = h; b.innerHTML = h; }
  };
  /* un conseil touché ouvre la télémétrie sur ce virage. Au doigt, on attend la fin du geste : un glissement fait défiler la page */
  const tip = (e) => (e.target.closest ? e.target.closest('[data-ct]') : null); let byTouch = false;
  const go = (e, x) => { e.preventDefault(); e.stopPropagation(); const t = Coach.tips[+x.dataset.ct]; if (t && t.c) Telem.show(G, { n: t.n, u: t.c.s / Track.total }); };
  $('resGains').addEventListener('pointerdown', (e) => { const x = tip(e); byTouch = e.pointerType === 'touch'; if (x && !byTouch) go(e, x); });
  $('resGains').addEventListener('click', (e) => { const x = tip(e); if (x && byTouch) { byTouch = false; go(e, x); } });
}

Object.assign(I18N.en, {
  'COACH DE PILOTAGE': 'DRIVING COACH', 'au virage {n}': 'at turn {n}', 'aux virages {n}': 'at turns {n}', 'dans ton meilleur tour': 'on your best lap', '{t} s par tour': '{t} s per lap',
  'Tu freines trop tôt {c}.': 'You brake too early {c}.', 'Environ {m} m plus tôt que {r} : retarde ton freinage petit à petit.': 'About {m} m earlier than {r}: move your braking point back little by little.',
  'Tu freines trop tard {c}.': 'You brake too late {c}.', 'Environ {m} m plus tard que {r}, et tu y perds de la vitesse : freine un peu avant pour mieux ressortir.': 'About {m} m later than {r}, and it costs you speed: brake a little sooner for a better exit.',
  'Tu passes trop lentement {c}.': 'You are too slow {c}.', 'Au plus lent, {v} de moins que {r} : relâche le frein plus tôt et garde de l\'élan.': 'At the slowest point, {v} less than {r}: release the brake earlier and carry more speed.',
  'Tu accélères trop tard {c}.': 'You get on the throttle too late {c}.', 'En sortie, {v} de moins que {r} : remets les gaz dès que la voiture se redresse.': 'On exit, {v} less than {r}: get back on the throttle as soon as the car straightens.',
  'Tu ralentis trop {c}.': 'You slow down too much {c}.', 'Ce passage se prend presque à fond : garde les gaz.': 'This section is almost flat out: stay on the throttle.',
  'Tu sors de la piste {c}.': 'You run off the track {c}.', 'C\'est arrivé dans {k} tours : entre un peu moins vite et garde les roues sur la piste.': 'It happened on {k} laps: enter a little slower and keep your wheels on the track.',
  'Tes tours sont irréguliers.': 'Your laps are inconsistent.', 'Ton tour habituel est {t} s plus lent que ton meilleur : cherche d\'abord à refaire le même tour.': 'Your usual lap is {t} s slower than your best: first try to repeat the same lap.',
  'Boucle deux tours complets, sans drapeau jaune ni arrêt au stand, et je te dirai où gagner du temps.': 'Complete two full laps, without a yellow flag or a pit stop, and I will tell you where to gain time.',
  'Rien à corriger : tu répètes ton meilleur tour dans tous les virages.': 'Nothing to fix: you repeat your best lap in every turn.', 'Rien à corriger dans les virages : tu tiens le rythme de {r}.': 'Nothing to fix in the turns: you match the pace of {r}.',
  'Point fort : tu gagnes {t} s sur {r} {c}.': 'Strong point: you gain {t} s on {r} {c}.'
});

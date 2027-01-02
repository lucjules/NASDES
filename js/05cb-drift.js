'use strict';
/* =====================================================================
   05cb. LE DRIFT, REFAIT DE ZÉRO (grande refonte 2.6, docs/DRIFT.md)
   1. La conduite (Drift.step, appelée par slideStep, 05-car.js). car.sb est l'angle de la caisse, car.sd le côté tenu (0 : elle roule droit).
      Lancer   frein à main (ou frein) avec un peu de volant ; ou les gaz, volant tourné à fond pendant un quart de seconde
      Tenir    volant vers l'intérieur : plus on tourne, plus elle se met en travers ; lever le pied referme l'angle
      Sortir   lâcher le volant : elle se remet droite toute seule, dans le sens de la route, en moins d'une seconde
      Enchaîner  volant de l'autre côté : elle bascule
      La trajectoire suit un peu le virage (beaucoup en Facile, un peu en Réaliste), et la glisse freine quand on arrive trop vite.
   2. Les points (Drift.tally), le même barème pour tout le monde : joueur, adversaires, écran partagé, en ligne.
   Aucun Math.random ici : ces lignes changent la course.
   ===================================================================== */
const Drift = (() => {
  const RAD = 180 / Math.PI, F1 = {}, F2 = {}, F3 = {};
  /* facile, réaliste : part de la trajectoire guidée en glissant et en sortant, largeur de route où l'aide ramène la voiture, aide en ligne droite volant lâché, volant et durée qui la lancent au gaz seul, frein de la glisse quand on va trop vite, part du choc pardonnée, part des points gardée après une faute */
  const MODE = [{ tenir: 0.72, sortir: 0.95, couloir: 0.45, droit: 0.6, gaz: [0.5, 0.1], trop: 42, max: 18, choc: 11, garde: 0.5 }, { tenir: 0.38, sortir: 0.6, couloir: 0.75, droit: 0, gaz: [0.7, 0.26], trop: 24, max: 9, choc: 7, garde: 0 }];
  const mode = () => MODE[Phys.real ? 1 : 0];

  /* vitesse que le virage permet à l'endroit s (m/s) */
  const allure = (s, lat, grip) => { const r = Track.cornerRadius(s, lat); return r === Infinity ? 1e9 : Math.sqrt(grip * Math.max(14, r)); };
  /* volant qui garde la voiture dans son couloir (−1 à 1) ; car.th est ici l'axe de la trajectoire */
  function guide(car, v, grip, lane) {
    const Ld = Math.max(11, 0.5 * v + 5); Track.frame(car.pj.s + Ld, F1);
    const err = normAngle(Math.atan2(F1.x + F1.lx * lane - car.x, F1.z + F1.lz * lane - car.z) - car.th); if (Math.abs(err) > 1) return null;          // à contresens, ou en train de faire des ronds : personne ne tient le volant à sa place
    const x = clamp(v * 2 * Math.sin(err) / Ld / (1.1 * grip / Math.max(v, 4)), -1, 1); return Math.sign(x) * Math.pow(Math.abs(x), 0.8);
  }
  /* adversaires : l'angle se prépare avant le virage et se garde entre deux virages proches */
  function pilote(car, v, grip) {
    const s = car.pj.s, a = Math.max(6, 0.35 * v), th = (d, F) => { Track.frame(s + d, F); return F.th; };
    const c0 = normAngle(th(a + 8, F1) - th(a - 4, F2)) / 12, c1 = normAngle(th(a + 1.1 * v, F1) - th(a + 0.7 * v, F3)) / Math.max(4, 0.4 * v);
    const q = (c) => smooth01((Math.abs(c) * v * v / grip - 0.12) / 0.4), n = q(c0), m = q(c1), c = n > 0.15 || n >= m ? c0 : c1, k = Math.max(n, 0.7 * m);
    car.sd = k > 0.1 ? Math.sign(c) : 0; return car.sd * k * (28 + 22 * ((car.ai && car.ai.skill) || 0.5)) / RAD;
  }

  /* un pas de conduite. Remplit SL (05-car.js : direction de la trajectoire, frein) et rend les m/s² perdus en glissant */
  function step(car, h, v, grip, thr, brk, surf) {
    const st = clamp(car.steer, -1, 1), M = mode(), hb = car.hb || 0, ok = !car.out && !car.flip && !car.pit && !car.hold && surf < 2, a = Math.abs(car.sb);
    SL.st = car.steer; SL.brk = Math.max(brk, hb);
    let want = 0, tau = 0.2, perdu = 2.2 * Math.sin(a);
    if (!ok || v < 3.5) { car.sd = 0; car.dk = 0; car.dx = 0; }
    else if (car.ai) { if (v > 9) want = pilote(car, v, grip); else car.sd = 0; }
    else {
      if (!car.sd) {          // elle roule droit : trois façons de la lancer
        car.dk = thr > 0.6 && brk < 0.2 && Math.abs(st) > M.gaz[0] && v > 8 ? (car.dk || 0) + h : 0;
        if (v > 6 && ((hb > 0.3 && Math.abs(st) > 0.12) || (brk > 0.2 && Math.abs(st) > 0.3 && v > 8) || car.dk > M.gaz[1])) { car.sd = Math.sign(st); car.dk = 0; car.dx = 0.9; car.dl = car.pj.lat; }
      }
      if (car.sd) {
        const k = st * car.sd;
        if (k < -0.35 && a < 0.22) { car.sd = -car.sd; car.dx = 0.9; }          // l'autre côté : elle bascule
        const kk = clamp(st * car.sd, 0, 1), tient = smooth01((kk - 0.05) / 0.2), pied = hb > 0.3 || brk > 0.2 ? 1 : 0.5 + 0.5 * thr;
        want = car.sd * tient * pied * ((Phys.real ? 20 + 34 * kk : 22 + 23 * kk) + 13 * hb + 5 * brk) / RAD;
        /* la trajectoire : le volant du joueur, et la route */
        let p = st * (0.35 + 0.65 * kk), g = M.sortir;
        if (tient > 0) { g = lerp(M.sortir, M.tenir * (1 - 0.35 * kk), tient); const L = M.couloir * Track.HW; car.dl = clamp(lerp(car.dl == null ? car.pj.lat : car.dl, clamp(car.pj.lat, -L, L), 1 - Math.exp(-h / 0.5)) + car.sd * (kk - 0.5) * 6 * h, -Track.HW + 2, Track.HW - 2); }          // le couloir glisse vers le milieu de la route ; volant à fond, il se resserre
        const r = v > 9 && Math.abs(car.pj.lat) < Track.HW + 2 ? guide(car, v, grip, clamp(car.dl, -Track.HW + 2, Track.HW - 2)) : null;
        if (r != null && !(k < -0.35)) p = lerp(p, r, g);
        SL.st = clamp(p, -1, 1); SL.brk = brk * 0.45;          // le frein met en travers, il n'arrête plus la voiture
        /* la glisse freine : un peu toujours, beaucoup si le virage est plus lent que toi ; et les roues qui patinent poussent moins */
        const lim = Math.min(allure(car.pj.s + 0.25 * v, car.pj.lat, grip), allure(car.pj.s + 0.7 * v, car.pj.lat, grip), 1.15 * allure(car.pj.s + 1.1 * v, 0, grip)), x = Math.min(1, a / 0.5);
        perdu += x * (clamp((v / lim - 0.86) * M.trop, 0, M.max) + 0.5 * thr * car.P.accel * (1 - Math.min(1, v / car.P.vMax)) + 3.5 * hb);
        if (!want) { tau = 0.13; if (a < 0.06) car.sd = 0; }
        /* Réaliste : frein à main gardé trop longtemps, volant à fond, elle part en tête-à-queue */
        car.dh = Phys.real && hb > 0.3 && kk > 0.8 && a > 0.75 ? (car.dh || 0) + h : 0; if (car.dh > 1.1) { car.dh = 0; car.spin = 1; }
      } else if (v > 9 && Math.abs(st) < 0.25 && Math.abs(car.pj.lat) < Track.HW + 2) {          // elle vient de se remettre droite : encore un instant d'aide pour suivre la route ; en Facile, volant lâché dans une ligne droite, elle reste dans la route
        const L = M.couloir * Track.HW; car.dx = Math.max(0, (car.dx || 0) - h);
        const g = Math.max(M.sortir * smooth01(car.dx / 0.5), M.droit * (1 - Math.abs(st) / 0.25) * (Track.cornerRadius(car.pj.s + 0.5 * v, 0) > 160 ? 1 : 0));
        if (g > 0) { const r = guide(car, v, grip, clamp(car.pj.lat, -L, L)); if (r != null) SL.st = lerp(car.steer, r, g); }
      }
    }
    if (want && want * car.sb < 0) tau = 0.16;
    const vif = car.ai ? 2.6 : 3.6; car.sb += clamp((want - car.sb) * (1 - Math.exp(-h / tau)), -vif * h, vif * h);
    if (!want && Math.abs(car.sb) < 0.002) car.sb = 0;
    return perdu;
  }

  /* ---------------- les points ---------------- */
  const CALME = 2.2;          // secondes droites avant que l'enchaînement soit encaissé
  const S0 = () => ({ pts: 0, run: 0, mul: 1, calm: 9, seg: 0, side: 0, deg: 0, on: false, wall: 0, wallT: 0, near: false, best: 0, links: 0, faults: 0, offT: 0, spinT: 0, hitT: 0, lab: '', labT: 0, labK: '', sec: 0, angS: 0, prox: 0 });
  const etat = (c) => c.dS || (c.dS = S0());
  const angle = (c) => (Math.hypot(c.vx, c.vz) > 3 ? normAngle(c.th - Math.atan2(c.vx, c.vz)) * RAD : 0);
  /* qualité de l'angle : rien sous 14°, tout de 36 à 58°, moins au-delà */
  const qA = (d) => (d < 14 ? 0 : d < 36 ? 0.35 + 0.65 * (d - 14) / 22 : d <= 58 ? 1 : Math.max(0.25, 1 - (d - 58) / 42));
  /* mètres entre l'arrière de la voiture et la protection la plus proche */
  function mur(c) {
    const s = c.pj.s, x = Math.sin(c.th - c.pj.th), tail = c.pj.lat - c.hl * x, w = c.hw * Math.abs(Math.cos(c.th - c.pj.th)), o = Barriers.outer(s), i = Barriers.inner(s);
    return Math.max(0, Math.min(o === o ? tail - w - o : 9, i === i ? i - tail - w : 9));
  }
  const dit = (S, k, lab) => { S.labK = k; S.lab = lab; S.labT = 1.5; };
  function banque(S) { const n = Math.round(S.run * S.mul); if (n > 0) { S.pts += n; S.best = Math.max(S.best, n); if (n >= 100) dit(S, 'ok', '+' + fmtInt(n)); } S.run = 0; S.mul = 1; }
  function faute(S, lab) { const k = mode().garde; if (S.run * S.mul > 30) { S.faults++; S.pts += Math.round(S.run * S.mul * k); dit(S, 'ko', T(lab)); } S.run = 0; S.mul = 1; S.on = false; S.calm = 9; S.side = 0; }
  /* bonus : points ajoutés à l'enchaînement par un mode (zone peinte, voiture collée au meneur) */
  function bonus(c, n, k, lab) { const S = etat(c); S.run += n; if (lab) dit(S, k, lab); }
  function tally(c, dt) {
    const S = etat(c), v = Math.hypot(c.vx, c.vz), d = angle(c), deg = Math.abs(d), sg = Math.sign(d), M = Track.HW; S.deg = deg; S.labT = Math.max(0, S.labT - dt); S.hitT = Math.max(0, S.hitT - dt);
    S.offT = Math.abs(c.pj.lat) > M + 1.4 && v > 5 ? S.offT + dt : 0; S.spinT = deg > 105 && v > 5 ? S.spinT + dt : 0;
    if (S.offT > 0.3) { faute(S, 'SORTIE DE PISTE'); return; } if (S.spinT > 0.2) { faute(S, 'TÊTE-À-QUEUE'); return; }
    if (c.impact > 4.5 && !S.hitT) { S.hitT = 1.2; faute(S, 'CHOC'); return; }
    const on = deg >= 14 && deg <= 105 && v > 6;
    if (on) {
      if (S.run > 0 && (sg !== S.side || !S.on) && deg > 18) { if (S.seg > 0.5 && (sg !== S.side || S.calm > 0.3)) { S.mul = Math.min(5, S.mul + 1); S.links++; dit(S, 'lien', T('ENCHAÎNÉ') + ' ×' + S.mul); } if (sg !== S.side || S.calm > 0.3) S.seg = 0; S.side = sg; S.on = true; }
      else if (!(S.run > 0)) { S.side = sg; S.links++; S.on = true; S.seg = 0; }
      const q = clamp((v - 4) / 16, 0.2, 1.25), g = mur(c), w = S.wall = g < 2.4 && g > 0 ? 1 - g / 2.4 : 0;
      S.run += dt * qA(deg) * q * (100 + 110 * w); S.calm = 0; S.seg += dt; S.sec += dt; S.angS += deg * dt;
      S.wallT = w > 0.15 ? S.wallT + dt : 0; if (S.wallT > 0.25 && S.wallT - dt <= 0.25) { S.near = true; dit(S, 'mur', T('AU RAS DU MUR')); }
    } else { S.wall = S.wallT = 0; S.calm += dt; if (S.run > 0 && S.calm > CALME) banque(S); }
  }
  const total = (c) => { const S = c.dS; return S ? S.pts + Math.round(S.run * S.mul) : 0; };
  /* la note des juges, tirée des points et de rien d'autre : tes points par mètre, face à un bon passage de référence sur ce circuit
     (calculé sur son tracé : virages, enchaînements, lignes droites). Deux fois la référence : 55/100 ; trois fois : 70 ; murs frôlés, sans une faute : 90 */
  let parK = '', parV = 3;
  function par(grip) {
    const k = (Track.def.id || '') + '|' + Math.round(Track.total) + '|' + Math.round(grip * 10) + '|' + Track.cornerRadius(Track.total * 0.31, 0); if (k === parK) return parV; parK = k;
    const ds = 2, n = Math.ceil(Track.total / ds), V = new Float32Array(n), F = {}, C = new Float32Array(n); let th = 0;
    for (let i = 0; i < n; i++) V[i] = Math.min(46, 0.95 * allure(i * ds, 0, grip));
    for (let q = 0; q < 2; q++) { for (let i = 0; i < n; i++) { const o = (i + n - 1) % n; V[i] = Math.min(V[i], Math.sqrt(V[o] * V[o] + 2 * 6 * ds)); } for (let i = n - 1; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[(i + 1) % n] ** 2 + 2 * 9 * ds)); }
    for (let i = 0; i < n; i++) { Track.frame(i * ds, F); const a = F.th; Track.frame(i * ds + 12, F); C[i] = normAngle(F.th - a) / 12; }
    let pts = 0, run = 0, mul = 1, side = 0, calm = 9;
    for (let q = 0; q < 2; q++) { if (q) pts = 0; for (let i = 0; i < n; i++) {          // deux tours : le second compte, lancé
      const v = V[i], dt = ds / v, k2 = Math.abs(C[i]) * v * v / grip;
      if (k2 > 0.22) { const sg = Math.sign(C[i]); if (run > 0 && (sg !== side || calm > 0.3)) mul = Math.min(5, mul + 1); side = sg; calm = 0; run += dt * 82 * clamp((v - 4) / 16, 0.2, 1.25); }
      else { calm += dt; if (calm > CALME) { pts += run * mul; run = 0; mul = 1; } }
    } }
    return parV = Math.max(0.5, (pts + run * mul) / Track.total);
  }
  const note = (c) => { const n = total(c); return n > 0 ? clamp(Math.round(100 * (1 - Math.exp(-0.4 * n / Math.max(0.35 * Track.total, c.dist || 0) / par(c.P.grip)))), 0, 100) : 0; };
  const grade = (n) => (n >= 90 ? 'S' : n >= 75 ? 'A' : n >= 60 ? 'B' : n >= 40 ? 'C' : 'D');

  /* ---------------- les formats de Course rapide ---------------- */
  const FORMATS = [
    { id: 'solo', n: 'Solo', cars: 1, d: 'Seul en piste, pour la meilleure note des juges.' },
    { id: 'cote', n: 'Côte à côte', cars: 2, d: 'Deux voitures partent ensemble. Le plus de points gagne.' },
    { id: 'duel', n: 'Duel', cars: 2, d: 'L\'un mène, l\'autre le colle, puis on échange. La meilleure somme gagne.' },
    { id: 'equipe', n: 'Équipe', cars: 4, d: 'Deux contre deux : les points des copains s\'ajoutent.' },
    { id: 'libre', n: 'Parcours libre', cars: 1, d: 'Ni tours ni juges : tu roules, tu t\'entraînes, tu t\'arrêtes quand tu veux.' }
  ];
  const isOn = (G) => !!(G.curDisc && G.curDisc.scoring === 'drift');
  /* le format de la course en cours : '' hors drift ; course rapide : celui du menu ; carrière : duel ; en ligne, défis, écran partagé : côte à côte */
  const format = (G) => (!isOn(G) ? '' : G.netRun || G.special || G.qm ? 'cote' : G.mode === 'career' ? 'duel' : FORMATS[(Save.quick.last && Save.quick.last.drf) | 0].id);
  const fiche = (G) => FORMATS.find((f) => f.id === format(G));
  const seul = (G) => { const f = format(G); return f === 'solo' || f === 'libre'; };
  /* un passage dure une bonne minute, quel que soit le circuit */
  const laps = (G, tdef) => (format(G) === 'libre' ? 199 : clamp(Math.round(80 / lapReal(tdef, G.curDisc)), 1, 4));
  return { step, tally, bonus, banque, faute, etat, angle, mur, total, note, par, grade, qA, FORMATS, isOn, format, fiche, seul, laps, mode };
})();

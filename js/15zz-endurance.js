'use strict';
/* =====================================================================
   15zz. ENDURANCE (plan 2027, lot 11 ; plan 05-voitures.md §3.17-3.18, 02-histoire.md §7.3)
   - GT, prototype et hypercar à la taille de leur fiche (modèles : 05e-content.js, 05f-gp.js, 05c-bodies.js) et avec
     leur empattement réel (rayon de braquage).
   - Le format d'endurance, pour les manches de la voie Endurance de l'histoire (lieu avec `endu`) et sa course finale
     (HIST_PRO[k].endu) ; la voie elle-même est dans 15zza-voie-endurance.js :
       · relais de pilotes : la course est coupée en relais (endu.st, par exemple ['me', 'mate', 'me']). À la fin de son
         relais, le joueur doit s'arrêter : le stand est demandé tout seul, et deux tours de retard donnent une pénalité
         « temps de conduite dépassé ». Pendant le relais du coéquipier, l'IA conduit la voiture (au niveau du
         coéquipier) ; on regarde en ×1, ×2, ×4, ou on passe directement au relais suivant. Le coéquipier rentre à la
         fin de son relais et rend le volant. Les adversaires s'arrêtent aux mêmes moments (à un tour près) ;
       · trois pilotes ou plus : endu.who donne le nom du pilote de chaque relais (null pour toi) ;
       · le temps de conduite de chacun, affiché pendant la course et à l'arrivée ;
       · un plateau à plusieurs classes (endu.classes : [{ disc, share }], de la plus rapide à la plus lente) : les
         classes plus lentes partent en fond de grille, les drapeaux bleus viennent de 15n ; à l'arrivée, la place dans
         la classe du joueur ;
       · un cycle jour-nuit accéléré : endu.start (heure du départ) et endu.hours (heures représentées par la course).
         Le ciel suit l'heure de la course (Amb.setPath, 15l), heure par heure : jour, fin d'après-midi, crépuscule,
         nuit, aube. Une horloge s'affiche ;
       · sans voie des stands (salle de kart) : relais lancés. Tous les équipages changent de pilote au même tour, sur la ligne, sans s'arrêter ;
         les rivaux changent d'allure avec leur pilote. Le dernier tour de chaque relais est annoncé.
   ===================================================================== */
Object.assign(VEH_DIM, { gt: [4.6, 2.04, 700], proto: [4.75, 1.9, 700], hyper: [5.0, 2.0, 700] });
Object.assign(VEH_WB, { gt: 2.7, proto: 3.0, hyper: 3.05 });
Rules.WHY.relay = 'temps de conduite dépassé';

const ENDU_CLS = { hyper: 'Hypercar', proto: 'Prototype', gt: 'GT' };
/* heure de la journée → ciel */
const enduSky = (h) => { h = ((h % 24) + 24) % 24; return h >= 7 && h < 17 ? 'day' : h >= 17 && h < 19 ? 'golden' : h >= 19 && h < 21 ? 'dusk' : h >= 5 && h < 7 ? 'dawn' : 'night'; };
const enduClock = (h) => { h = ((h % 24) + 24) % 24; const m = Math.floor(h * 60 + 1e-6); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

const Endu = (() => {
  const G = Game;
  let E = null, bar = null, clk = null;
  /* réglage de la course : lieu d'histoire (venue.endu) ; Endu.force(cfg) pour la course suivante (bancs d'essai) */
  let forced = null;
  function cfgOf(Gm) {
    const f = forced; forced = null; if (f) return f;
    if ((typeof Tuto !== 'undefined' && Tuto.on) || (typeof Duo !== 'undefined' && Duo.on) || (Gm.mgrRace && Gm.mgrDrv && Gm.mgrDrv())) return null;
    if (Gm.qm && Gm.qm.id === 'inv') return Gm.qm.endu || null;          // épreuve sur invitation (13p-epreuves.js)
    const sp = Gm.special; if (sp && sp.id === 'hist') return (sp.cfg && sp.cfg.endu) || null;          // course finale de la voie (HIST_PRO[k].endu, 15zza)
    if (Gm.mode === 'career' && !sp && Gm.venue && Gm.venue.endu) return Gm.venue.endu;
    /* volet E : relais de pilotes hors histoire — course rapide et carrière d'endurance (GT, proto, hyper), courses longues
       seulement (20 min et plus : deux changements de pilote en 5 min n'avaient pas de sens), réglage « Relais de pilotes », jamais en ligne (le coéquipier IA désynchroniserait le salon) ni en sprint */
    const D = Gm.curDisc;
    if (!sp && !Gm.netRun && D && D.relay && (Save.opt.relay | 0) && Gm.race && Gm.race.laps >= 8 && Gm.race.laps * lapRace(Track.def, D) >= 1200 && !(Gm.wkRun && (Gm.wkRun.k === 'sprint' || Gm.wkRun.k === 'prefinal'))) {
      const mateCar = Gm.mode === 'career' && Gm.career && Gm.cars[Gm.career.mate];
      return { st: ['me', 'mate', 'me'], mate: mateCar ? mateCar.name : T('Ton coéquipier'),
        mk: mateCar && mateCar.ai ? clamp(0.72 + 0.28 * (mateCar.ai.skill || 0.6), 0.7, 0.98) : clamp(0.72 + 0.28 * ((Save.quick.last.skill | 0) / 100), 0.7, 0.98) };
    }
    return null;
  }
  /* plateau à plusieurs classes : les plus lentes en fond de grille (le joueur garde la sienne) */
  function classes(Gm, list) {
    const D = Gm.curDisc, grid = Gm.cars.filter((c) => !c.absent).sort((a, b) => a.rank - b.rank);
    let end = grid.length;
    /* classes plus rapides que la tienne (front) : devant sur la grille, numérotées en négatif (le plus petit numéro est le plus rapide) */
    const fr = list.filter((x) => x.front); let at = 0;
    const oth = grid.filter((q) => q !== Gm.player), mel = oth.map((c, i) => [c, i * 5 % oth.length + i / 100]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);          // prises dans toute la grille : il reste des voitures de ta classe devant toi
    fr.forEach((x, k) => { const D2 = DISC[x.disc], n = Math.round(grid.length * x.share); for (const c of mel.slice(at, at + n)) { c.cls = k - fr.length; Gm.habille(c, D2.body); reDiscipline(c, D, D2); } at += n; });
    if (fr.length) { const L = grid.filter((c) => c.cls < 0).concat(grid.filter((c) => !(c.cls < 0))); L.forEach((c, k) => { Starts.put(Gm, c, k); c.rank = k + 1; }); }
    for (let k = list.length - 1; k >= 0; k--) {
      const D2 = DISC[list[k].disc], n = Math.round(grid.length * list[k].share); if (!D2 || list[k].front) continue;
      for (const c of grid.slice(Math.max(1, end - n), end)) { if (c === Gm.player) continue; c.cls = k + 1; if ((c.kind || 'stock') !== D2.body || c.mdl !== Modeles.forCar(D2.body, c, Gm) || c.lod !== CarLOD.of(c)) Gm.habille(c, D2.body); reDiscipline(c, D, D2); }
      end = Math.max(1, end - n);
    }
  }
  function start(Gm) {
    E = null; document.body.classList.remove('endurace', 'endumate');
    const cfg = cfgOf(Gm); if (!cfg) return;
    const R = Gm.race, st = (cfg.st || ['me', 'mate', 'me']).slice(), n = st.length, b = [];
    for (let k = 1; k < n; k++) { const x = Math.max(2, Math.min(Math.round(k * R.laps / n), cfg.who ? R.laps - 1 - n + k : 1e9), (b[b.length - 1] || 0) + 1); if (x <= R.laps - 2) b.push(x); }          // fin de relais : jamais au 1er tour (le départ), au plus tard à l'avant-dernier (deux tours pour rentrer)
    if (b.length < n - 1) st.length = b.length + 1;          // course trop courte : moins de relais
    for (const c of Gm.cars) c.eSt = 0;
    E = { cfg, st, b, k: 0, drv: st[0], asked: false, pen: false, toMate: false, time: { me: 0, mate: 0 }, spd: 1, n: 0, vol: !!CFG.pit.none, mate: (cfg.who && cfg.who.find((x) => x)) || cfg.mate || 'Noa Lemaire', mk: cfg.mk || 0.86, cls: ENDU_CLS[Gm.curDisc && Gm.curDisc.id] || '' };
    if (cfg.classes && !(Gm.curDisc && Gm.curDisc.multi)) classes(Gm, cfg.classes);
    if (Gm.curDisc && Gm.curDisc.multi) E.cls = ENDU_CLS[Gm.curDisc.body] || E.cls;
    if (!Gm.cars.some((c) => !c.absent && c.cls)) E.cls = '';          // une seule classe : la place dans la classe est la place tout court
    if (cfg.hours && typeof Amb !== 'undefined' && Amb.setPath) {          // le ciel heure par heure, sur toute la course
      const steps = clamp(Math.round(cfg.hours), 2, 24), P = [];
      for (let i = 0; i <= steps; i++) P.push(Salles.ferme() && Track.def.salle.ciel ? Track.def.salle.ciel : enduSky(cfg.start + cfg.hours * i / steps));          // sous un toit, l'heure tourne et la lumière reste
      Amb.setPath(Gm, P, 1);
    }
    document.body.classList.add('endurace');
    paint(Gm);
  }
  const progress = (Gm) => (typeof Amb !== 'undefined' && Amb.progress ? Amb.progress(Gm) : 0);
  const mmss = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  /* horloge, relais en cours, temps de conduite ; barre du relais du coéquipier */
  function paint(Gm) {
    if (!E) return;
    if (!clk) { clk = document.createElement('div'); clk.id = 'enduClock'; clk.setAttribute('aria-live', 'off'); document.body.appendChild(clk); }
    const p = Gm.player, bk = E.b[E.k], parts = [];
    if (E.cfg.hours) parts.push('<b>' + enduClock(E.cfg.start + E.cfg.hours * progress(Gm)) + '</b>');
    parts.push(T('Relais {a}/{b}', { a: E.k + 1, b: E.st.length }) + ' · ' + (E.drv === 'me' ? T('toi') : escH(E.mate)));
    if (bk != null && E.drv === 'me' && !E.skip) parts.push(T(E.vol ? 'relais au tour {n}' : 'box au tour {n}', { n: bk }));
    if (E.cls && p.clsRank) parts.push(T('{c} : P{r}', { c: T(E.cls), r: p.clsRank }));
    const h = parts.join(' · '); if (clk._h !== h) { clk._h = h; clk.innerHTML = h; }
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'enduBar'; document.body.appendChild(bar);
      bar.addEventListener('pointerdown', (e) => { const c = e.target.closest ? e.target.closest('[data-en]') : null; if (!c || !E) return; e.preventDefault(); E.spd = +c.dataset.en; bar._h = ''; paint(Game); });
    }
    if (E.drv === 'mate') {
      const ch = (v, t) => '<div class="chip' + (E.spd === v ? ' on' : '') + '" data-en="' + v + '" role="button">' + t + '</div>';
      const R = Gm.race, hb = '<b>' + T('RELAIS DE {n}', { n: escH(E.mate).toUpperCase() }) + '</b><span>' + T('tour {a}/{b}', { a: Math.min(p.lapNo, R.laps), b: R.laps }) + (bk != null ? ' · ' + T('rend le volant au tour {n}', { n: bk }) : '') + '</span><div class="qchips">' + ch(1, '×1') + ch(2, '×2') + ch(4, '×4') + (bk != null ? ch(99, T('Jusqu\'à ton relais ⏩')) : ch(99, T('Jusqu\'à l\'arrivée ⏩'))) + '</div>';
      if (bar._h !== hb) { bar._h = hb; bar.innerHTML = hb; }
    }
  }
  /* à chaque pas : temps de conduite, relais à demander, pénalité de retard, arrêt du coéquipier, place dans la classe */
  function tick(Gm, dt) {
    const R = Gm.race, p = Gm.player; if (!E || R.state !== 'green' || p.finished || p.out) return;
    E.time[E.drv] += dt; E.stintT = (E.stintT || 0) + dt; if (E._k !== E.k) { E._k = E.k; E.stintT = 0; E.maxPen = false; }
    { const est = R.laps * lapRace(Track.def, Gm.curDisc), maxStint = est / Math.max(1, E.st.length) * 1.2; if (E.stintT > maxStint && !E.maxPen && !p.pit) { E.maxPen = true; Rules.penalize(Gm, p, 'relay'); Gm.toast(T('Temps de conduite maximal du relais dépassé'), 3000); } }          // A42 : relais chronométrés, pas seulement au nombre de tours
    const bk = E.b[E.k];
    if (E.vol) { lances(Gm, p, bk); return; }
    if (bk != null && !p.pit) {
      if (E.drv === 'me') {
        if (E.skip) return;
        if (p.lapNo >= R.laps) {          // dernier tour et relais toujours pas fait : par relais manqué, ce que coûte un arrêt plus 10 s (sinon rouler seul faisait gagner les arrêts ; avant l'audit 8, lot E : un tour entier par relais)
          E.skip = E.b.length - E.k; if (p.pen && p.pen.why === 'relay') p.pen = null; Gm.pitReq = false;
          const r = Rules.penalize(Gm, p, 'relayMiss', { k: Rules.skipS(Gm) * E.skip, fin: true }); E.skipS = r ? r.s : 0; paint(Gm); return;
        }
        if (p.lapNo >= bk && !Gm.pitReq && E.askLap !== p.lapNo) {          // demandé à chaque tour tant que l'arrêt n'a pas eu lieu (une demande perdue au départ lancé restait sans suite)
          E.askLap = p.lapNo; Gm.pitReq = true; Gm.toast(E.asked ? T('Relais : rentre au stand à ce tour') : T('Fin de ton relais : box à ce tour, {n} prend le volant', { n: E.mate }), 3200); E.asked = true;
        }
        if (p.lapNo >= bk + 2 && !E.pen) { E.pen = true; Rules.penalize(Gm, p, 'relay'); }
      } else if (p.lapNo >= bk) {
        const PT = CFG.pit, ss = Track.sSigned(p.pj.s);
        if (!PT.none && ss >= PT.takeS && ss < PT.takeS + 70) Gm.startPit(p, ss);
      }
    }
  }
  /* relais lancés : la ligne passée au bout du dernier tour d'un relais, le volant change de main */
  function lances(Gm, p, bk) {
    for (const c of Gm.cars) {          // les rivaux aussi : trois pilotes par kart, pas tous aussi rapides
      if (c === p || c.absent || !c.ai || c.finished) continue; const k = c.eSt || 0; if (E.b[k] == null || c.lapNo <= E.b[k]) continue;
      c.eSt = k + 1; if (c.eSk == null || k === 0) c.eSk = c.ai.skill; c.ai.skill = clamp(c.eSk + (hash2(c.id * 7 + c.eSt, 31) - 0.5) * 0.2, 0.1, 0.98);
    }
    if (bk == null || p.lapNo < bk) return;
    if (p.lapNo === bk) {
      if (E.drv === 'me') { if (!E.asked) { E.asked = true; Gm.toast(T('Dernier tour de ton relais : {n} t\'attend sur la ligne', { n: (E.cfg.who && E.cfg.who[E.k + 1]) || E.mate }), 3200); } }
      else if (E.st[E.k + 1] === 'me' && !E.asked && Track.wrap(-p.pj.s) < 130) { E.asked = true; E.spd = 1; if (bar) bar._h = ''; Gm.toast(T('À toi dans un instant : reprends le volant à la ligne'), 2600); }          // l'accéléré s'arrête assez tôt pour se préparer
      return;
    }
    const was = E.mate; E.k++; E.n++; E.asked = false; const nx = E.st[E.k] || E.drv; if (E.cfg.who && E.cfg.who[E.k]) E.mate = E.cfg.who[E.k];
    if (nx !== E.drv) { E.drv = nx; E.spd = 1; if (nx === 'mate') { p.ai = null; Gm.toast(T('Relais : {n} prend le volant', { n: E.mate }), 2600); } else { p.steer = 0; Gm.toast(T('Relais : à toi ! Relais {a}/{b}', { a: E.k + 1, b: E.st.length }), 2600); } Sound.chime(); }
    else if (nx === 'mate' && was !== E.mate) Gm.toast(T('Relais : {n} prend le volant', { n: E.mate }), 2600);
    if (bar) bar._h = ''; paint(Gm);
  }
  function ranks(Gm) {
    const p = Gm.player; if (!E || !E.cls) return;
    let r = 1; for (const c of Gm.cars) if (c !== p && !c.absent && (c.cls || 0) === (p.cls || 0) && c.rank < p.rank) r++;
    p.clsRank = r;
  }

  /* ---------- branchements ---------- */
  G.enduStart = function () { try { start(this); } catch (e) { E = null; console.warn(e); } };          // R8 : appelé par Game.startRace
  const ini = G.init; G.init = function () {
    const ok = ini.apply(this, arguments); if (!this.player) return ok;
    const pc = this.playerCtrl, self = this;
    this.playerCtrl = (car, dt) => {          // relais du coéquipier : l'IA conduit la voiture du joueur (et la sort des stands quand il prend le volant)
      if (!E || car.finished || !(E.drv === 'mate' || (E.toMate && car.pit && car.pit.stage === 'out'))) return pc(car, dt);
      if (!car.ai) { AI.make(car, self.rng, car.pj.lat, false); car.ai.skill = E.mk; car.ai.aggr = 0.35; }
      return AI.control(car, dt, self);
    };
    this.player.ctrl = this.playerCtrl;
    return ok;
  };
  /* R8 : appelé par Game.update ; faux sans endurance en cours (un seul pas, Game.frameStep). Pendant le relais du coéquipier en accéléré,
     plusieurs pas par image */
  G.enduUpdate = function (dt) {
    if (!E) return false;
    const R = this.race, p = this.player, mate = E.drv === 'mate' && R.state === 'green' && !p.finished && !p.out;
    document.body.classList.toggle('endumate', mate);
    p.manual = mate ? false : this.profile.opt.gearbox === 1;          // le coéquipier roule en boîte auto ; au retour du joueur, sa boîte (avant : restait automatique jusqu'à la fin)
    if (mate && E.spd === 99) {          // jusqu'au relais suivant (ou à l'arrivée) : autant de pas que possible pendant ~24 ms
      const t0 = performance.now(); let n = 0;
      do { this.frameStep(0.05); tick(this, 0.05); n++; } while (n < 600 && performance.now() - t0 < 24 && E && E.drv === 'mate' && this.race.state === 'green' && !this.player.finished);
    } else for (let i = 0, k = mate ? E.spd : 1; i < k; i++) { this.frameStep(dt); tick(this, dt); }
    if (!E) return true;
    this._enduT = (this._enduT || 0) - dt; if (this._enduT <= 0) { this._enduT = 0.25; ranks(this); paint(this); }
    return true;
  };
  /* le changement de pilote se fait à l'arrêt (un vrai arrêt, pas un passage de pénalité) à la fin d'un relais */
  const lp = G.leavePit; G.leavePit = function (c, done) {
    if (E && c !== this.player && done && c.pit && !c.pit.pass && !c.pit.sg) c.eSt = (c.eSt || 0) + 1;          // relais des adversaires : leurs vrais arrêts (pitStops compte aussi les passages de pénalité, qui faisaient sauter un relais)
    if (!E || c !== this.player || !c.pit) return lp.apply(this, arguments);
    const change = !!done && !c.pit.pass && !c.pit.sg && !E.skip && E.k < E.b.length && c.lapNo >= E.b[E.k] - 1;
    let nx = E.drv;
    const was = E.mate; if (change) { E.k++; nx = E.st[E.k] || E.drv; if (E.cfg.who && E.cfg.who[E.k]) E.mate = E.cfg.who[E.k]; }
    if (nx !== E.drv || E.drv === 'mate') c.pit.manual = true;          // le message du relais remplace « Sortie des stands : à toi ! » (et le coéquipier qui purge une pénalité garde le volant)
    const r = lp.apply(this, arguments);
    E.toMate = false;
    if (change) {
      E.asked = false; E.askLap = -1; E.pen = false; E.n++;
      if (nx !== E.drv) { E.drv = nx; if (nx === 'mate') { c.ai = null; E.spd = 1; this.toast(T('Relais : {n} prend le volant', { n: E.mate }), 2600); } else { E.spd = 1; this.toast(T('Relais : à toi ! Relais {a}/{b}', { a: E.k + 1, b: E.st.length }), 2600); } }
      else if (nx === 'mate' && was !== E.mate) this.toast(T('Relais : {n} prend le volant', { n: E.mate }), 2600);          // d'un coéquipier à l'autre
      if (bar) bar._h = ''; paint(this);
    }
    return r;
  };
  /* temps du changement de pilote : 6 s à chaque relais (joueur : le pilote change ; adversaires : l'arrêt de la fin d'un relais).
     Les prototypes ont déjà 6 s après 4 tours ou plus (15n) : on ne les compte pas deux fois. */
  const relayStop = (Gm, c) => {
    if (!E || !c.pit || c.pit.pass || c.pit.sg) return false;
    if (c === Gm.player) return !E.skip && E.k < E.b.length && c.lapNo >= E.b[E.k] - 1 && (E.st[E.k + 1] || E.drv) !== E.drv;
    const k = c.eSt || 0; return k < E.b.length && c.lapNo >= E.b[k] - 1;
  };
  const sv = G.serviceTime; G.serviceTime = function (c) {
    let t = sv.call(this, c); const D = this.curDisc;
    if (!relayStop(this, c)) return t;
    if (c === this.player && E.drv === 'me') { E.toMate = true; c.pit.assist = false; }          // le coéquipier ressort la voiture
    if (!(D && D.relay && c.lapNo - c.lastPitLap >= 4)) { t += 6; if (c === this.player && c.pit) this.toast(T('Relais : changement de pilote (+6 s)'), 2200); }          // (sinon 15n l'a déjà annoncé)
    return t;
  };
  /* les adversaires changent aussi de pilote : un arrêt par relais, à un tour près */
  const aw = G.aiWantsPit; G.aiWantsPit = function (c) {
    if (aw.call(this, c)) return true;
    if (!E || c === this.player || !c.ai || c.pit || c.finished || c.out || c.gone) return false;
    const k = c.eSt || 0, bk = E.b[k]; if (bk == null) return false;
    return c.lapNo >= bk + (c.idx % 3) - 1 && c.lapNo > c.lastPitLap && c.lapNo < this.race.laps;          // (le tour compte déjà en sortant des stands : un tour d'écart suffit)
  };
  /* arrivée : place dans la classe, relais et temps de conduite */
  G.resEndu = function () {          // R9 : appelé par Game.drawResults
    const rg = $('resGains'); if (!E || !rg) return;
    const p = this.player, g = (a, b) => '<div class="g"><span>' + a + '</span><em>' + b + '</em></div>';
    let h = '<h3 style="margin-top:12px">' + T('ENDURANCE') + '</h3>';
    if (E.cls && p.clsRank) h += g(T('Place dans la classe {c}', { c: T(E.cls) }), ord(p.clsRank));
    h += g(T('Relais faits'), E.n + ' / ' + (E.st.length - 1)) + (E.skip ? g(T('Relais manqués'), E.skip + ' · ' + T('{s} s de pénalité', { s: E.skipS || 0 })) : '') + g(T('Temps de conduite · toi'), mmss(E.time.me)) + g(T('Temps de conduite · {n}', { n: escH(E.cfg.who ? E.cfg.who.filter((x) => x).join(', ') : E.mate) }), mmss(E.time.mate));
    let b = rg.querySelector('.enx'); if (!b) { rg.insertAdjacentHTML('beforeend', '<div class="enx"></div>'); b = rg.querySelector('.enx'); }
    if (b._h !== h) { b._h = h; b.innerHTML = h; }
  };
  const sm = G.setMode; if (sm) G.setMode = function () { const r = sm.apply(this, arguments); if (this.race && this.race.state === 'menu') { E = null; document.body.classList.remove('endurace', 'endumate'); } return r; };
  return { get on() { return E; }, force(cfg) { forced = cfg || null; }, enduSky };
})();

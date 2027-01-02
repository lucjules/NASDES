'use strict';
/* =====================================================================
   15z. INCIDENTS RÉALISTES (OVALIA 4)
   Avant : le moindre accident sortait la voiture de sécurité, même en karting ; une épave hors course pouvait rester sur la piste
   jusqu'à l'arrivée (rien ne l'enlevait tant que le drapeau restait vert) ; dépasser une voiture accidentée ou au ralenti sous
   drapeau jaune valait une pénalité.
   Maintenant, chaque incident crée une ZONE à l'endroit où il a lieu :
   - drapeau jaune LOCAL (seulement dans la zone) : on ralentit, on ne dépasse pas ; un commissaire agite le drapeau au poste ;
   - des commissaires (en orange) vont à pied ramasser les débris, poussent ou font enlever la voiture arrêtée, puis rentrent ;
   - selon la série :
       karting et catégories de fête (tondeuses, derby, monstres), rallycross, drift : drapeau jaune local seulement ;
       circuits routiers : jaune local ; voiture de sécurité VIRTUELLE (vitesse limitée partout) si une voiture est immobilisée
       sur la piste ; vraie voiture de sécurité seulement pour un gros accident (plusieurs voitures arrêtées sur la piste) ;
       ovales : neutralisation (caution) avec la voiture de sécurité, comme en vrai — y compris pour des débris sur la piste ;
   - dépassement sous jaune (local, virtuel ou voiture de sécurité) : il faut rendre la place, sauf si la voiture dépassée
     est accidentée, arrêtée, au ralenti, hors de la piste ou rentre aux stands — celles-là, on a le droit de les passer.
   ===================================================================== */
const Incidents = (() => {
  const zones = [];
  const LOCAL = /^(kart|mower|derby|monster|rx|drift)$/;
  let vsc = null, scanT = 0;
  /* série : 'local' (jaunes locaux seulement), 'road' (jaune local / VSC / voiture de sécurité), 'oval' (caution) */
  function group(G) {
    const D = G.curDisc || DISC.stock, d = Track.def || {};
    if (LOCAL.test(D.id)) return 'local';
    /* refonte R14 : le règlement suit la série, pas la forme du circuit. Séries américaines : neutralisation complète, même sur un
       circuit routier (pas de voiture de sécurité virtuelle) ; séries FIA : jaune local, VSC, voiture de sécurité, même sur un ovale.
       Avant : choisi d'après le tracé (un stock-car au roval avait une VSC, un Grand Prix sur un tracé relevé une neutralisation). */
    if (typeof US_SERIES !== 'undefined') return US_SERIES.has(D.id) ? 'oval' : 'road';
    const road = !!(d.segs && d.segs.some((s) => s[0] === 'A' && s[1] < 0)) && !(d.bankDeg > 0);
    return road ? 'road' : 'oval';
  }
  const onTrack = (c) => Math.abs(c.pj.lat) < Track.HW + 0.5;
  const sevOf = (c, kind, vn) => (kind === 'out' ? 2 : kind === 'crash' ? (vn >= 24 ? 2 : 1) : kind === 'stopped' ? (onTrack(c) ? 1.5 : 0.5) : 0.5);

  /* ---------- commissaires : un poste avec le drapeau jaune, des commissaires qui vont sur place ---------- */
  const MB = new THREE.Matrix4(), MAXF = 40, ZERO = new THREE.Matrix4().makeScale(0, 0, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), fr = {};
  let body = null, head = null, flag = null, broomH = null, broomB = null, added = false;
  function meshes(G) {
    if (added || !G.scene) return; added = true;
    body = head = true;          // commissaires : personnages articulés communs (06c-figures.js), en combinaison orange et casquette
    flag = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.95, 0.62).translate(0.5, 0, 0), new THREE.MeshBasicMaterial({ color: 0xffd23f, side: THREE.DoubleSide }), 12);
    /* balai (audit 7) : manche tenu à hauteur des mains, incliné vers l'avant ; brosse au sol */
    broomH = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 1.26, 0.04).rotateX(-0.66).translate(0.16, 0.56, 0.54), new THREE.MeshLambertMaterial({ color: 0x8a5a2b }), MAXF);
    broomB = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.09, 0.16).translate(0.16, 0.06, 0.95), new THREE.MeshLambertMaterial({ color: 0x2b2f36 }), MAXF);
    for (const m of [flag, broomH, broomB]) { m.frustumCulled = false; for (let i = 0; i < m.count; i++) m.setMatrixAt(i, ZERO); G.scene.add(m); }
  }
  const MO = {}, MAN = { plant: false, lean: 0, hip: 0.86, lL: 0, lR: 0, kL: undefined, kR: undefined, aL: 0, aR: 0, eL: undefined, eR: undefined, out: 0.1, look: 0 };
  function man(k, x, y, z, yaw, o) {
    Object.assign(MO, MAN, o); MO.x = x; MO.y = y; MO.z = z; MO.yaw = yaw; MO.suit = 0xff7a1a; MO.acc = 0xf2f4f7; MO.pants = 0xe86a10; MO.helm = -1; MO.capCol = 0xf2f4f7; MO.skin = undefined;
    Fig.set(Fig.RANGES.marshal[0] + k, MO);
  }
  const at = (s, lat) => { Track.frame(s, fr); return { x: fr.x + fr.lx * lat, z: fr.z + fr.lz * lat }; };
  function edgeLat(s, side) { return side > 0 ? Math.min(Track.innerAt ? Track.innerAt(s) : Track.infLat, Track.apronLat + 4) + 1.2 : Math.min(Track.wallLat, Barriers.outer(s)) - 1.4; }          // rambardes variables : le poste reste derrière la protection
  /* un virage relevé n'a pas de sol derrière son mur : le commissaire y flottait en plein ciel (dix mètres au Bowl). On se place alors à l'intérieur, au pied du relevé */
  const pied = (s, side) => { const h = at(s, edgeLat(s, side)); return Math.abs(ground(h.x, h.z).y - Track.elevAt(s)) < 0.8; }, cote = (s, side) => (pied(s, side) || !pied(s, -side) ? side : -side);
  /* où l'on VOIT un commissaire qui attend : derrière sa protection s'il y a du sol sous ses pieds ; sinon (pont, remblai, rampe d'un kart en salle), au bord de la
     route, contre la protection. Rien que pour l'image : la course ne lit que la place d'avant, la même à tous les niveaux graphiques */
  function place(s, side) {
    const l0 = lieu; lieu = s; let h = at(s, edgeLat(s, side)), y = ground(h.x, h.z).y; const vide = (Track.def.theme === 'riviera' && side > 0) || (Track.lieuId === 'ring' && side < 0 && Math.abs((Track.def.rev ? Track.total - s : s) - 2950) < 150), v = Track.def.salle || vide ? 99 : y - Paysage.groundY(h.x, h.z);          // rien sous les pieds derrière la protection : l'eau du port (Port-Azur), le haut du grand relevé (Boucle Sauvage)
    if (v > 0.55) { h = at(s, side > 0 ? Math.min(Track.innerAt ? Track.innerAt(s) - 0.6 : Track.infLat, Track.HW + (Track.def.salle ? 0.3 : 2.8)) : Math.max(Track.wallLat, Barriers.outer(s)) + 0.7); y = ground(h.x, h.z).y; }
    if (!Track.def.salle) { const t = Paysage.groundY(h.x, h.z); if (t > y && t < y + 4) y = t; }          // terrain qui monte derrière la protection : debout dessus, pas enterré (au-delà de quatre mètres, c'est le toit d'un tunnel)
    lieu = l0; return { x: h.x, z: h.z, y };
  }
  /* en marche ou au travail, derrière la protection : même règle que place. Avant, il ne valait que pour l'attente : en ville, ils marchaient à trois mètres
     au-dessus du trottoir. Rien que pour l'image */
  const PO = { x: 0, z: 0, y: 0 };
  function pose(x, z, y) {
    PO.x = x; PO.z = z; PO.y = y; const g = ground(x, z), s = g.s, l1 = side1(s), l0 = Math.max(Track.wallLat, Barriers.outer(s)) + 0.7; if (g.lat >= l0 && g.lat <= l1) return PO;
    const t = Track.def.salle ? -99 : Paysage.groundY(x, z);
    if (y - t > 0.55) { const h = at(s, g.lat < l0 ? l0 : l1); PO.x = h.x; PO.z = h.z; PO.y = ground(h.x, h.z).y; } else if (t > y && t < y + 4) PO.y = t;
    return PO;
  }
  const side1 = (s) => Math.min(Track.innerAt ? Track.innerAt(s) - 0.6 : Track.infLat, Track.HW + (Track.def.salle ? 0.3 : 2.8));
  function makeZone(G, c, kind) {
    const s = c.pj.s, sp = Track.wrap(s - 120); lieu = s; const side = cote(s, c.pj.lat > Track.HW * 0.3 ? 1 : -1); lieu = sp; const spSide = cote(sp, side); lieu = s;
    const z = { s, side, t: 0, kind, sev: 0, cars: [], parts: [], flag: 'none', calm: 0, crew: [], post: place(sp, spSide), postS: sp, postYaw: Math.atan2(fr.lx, fr.lz) };
    const n = 3;
    for (let k = 0; k < n; k++) { const hs = Track.wrap(s - 8 + k * 6), h = at(hs, edgeLat(hs, side)), v = place(hs, side); z.crew.push({ hx: h.x, hz: h.z, x: h.x, z: h.z, tx: h.x, tz: h.z, st: 'home', t: 0, job: null, ph: k * 1.7, gy: ground(h.x, h.z).y, ox: v.x - h.x, oz: v.z - h.z, oy: v.y, ow: 1 }); }
    zones.push(z); return z;
  }
  const near = (z, s, d) => Math.abs(Track.wrapDelta(s, z.s)) < d;
  /* une voiture ou des débris : ajout à la zone la plus proche (150 m), sinon nouvelle zone */
  function report(G, c, kind, vn) {
    if (!c || c.absent || (G.race.state !== 'green' && G.race.state !== 'finished')) return null;
    let z = zones.find((q) => !q.end && near(q, c.pj.s, 150));
    if (!z) { if (zones.length >= 8) return null; z = makeZone(G, c, kind); }
    const deb = kind === 'debris' || kind === 'litter';
    /* audit 7 : une zone vit plus longtemps (débris à balayer, 30 à 40 s). Un accident qui y arrive après 8 s sans voiture en cause
       est un nouvel épisode : sa gravité repart de zéro et le délai « voiture immobilisée » se compte depuis lui. Avant, chaque accrochage
       à moins de 150 m pendant le balayage s'ajoutait à la gravité de la zone, jusqu'à la voiture de sécurité (mesuré : 25 → 35
       neutralisations sur 90 courses). */
    if (!deb) { if (z.lastCar == null || z.t - z.lastCar > 8) { z.sevs = new Map(); z.ep = z.t; } z.lastCar = z.t; }
    if (!deb && !z.cars.includes(c)) z.cars.push(c);
    // gravité : la pire voiture, plus un demi-point par voiture en plus (un même accident signalé à chaque image ne compte qu'une fois)
    const sv = sevOf(c, kind, vn || 0); z.sevs = z.sevs || new Map(); if (!deb) z.sevs.set(c, Math.max(z.sevs.get(c) || 0, sv)); else z.base = Math.max(z.base || 0, sv);
    z.sev = Math.max(z.base || 0, ...z.sevs.values()) + 0.5 * Math.max(0, z.sevs.size - 1); z.calm = 0;
    return z;
  }
  /* décision selon la série et la gravité */
  function decide(G, z, prev) {
    const R = G.race; if (z.end) return;
    if (G.noCautions || (G.special && G.special.id === 'tuto') || !Sport.of(G).yellow) { z.flag = 'none'; return; }          // derby, camions monstres, drift : pas de drapeau jaune
    const grp = group(G), stoppedOn = z.cars.filter((c) => !c.gone && (c.out || (c.stillT || 0) > 1.5) && onTrack(c)).length, et = z.t - (z.ep || 0);          // et : âge de l'épisode en cours
    let want = 'local';
    /* ovale : voiture de sécurité pour un gros choc, une voiture qui ne repart pas ou des débris dans la trajectoire ; un accrochage ou un tête-à-queue
       dont on repart = jaune local (audit 6 : avant, le moindre choc à 13 m/s neutralisait, et 41 à 80 % des courses se roulaient au pas) */
    if (grp === 'oval') want = z.sev >= 2 || (stoppedOn >= 1 && et > 4) || (z.kind === 'debris' && z.parts.some((p) => p.on && !p.soft && p.zone === z && Math.abs(p.lat) < Track.HW - 1.5)) ? 'sc' : 'local';
    else if (grp === 'road') want = z.sev >= 3 || stoppedOn >= 2 ? 'sc' : stoppedOn >= 1 && et > (z.sev >= 2 ? 5 : 8) ? 'vsc' : 'local';          // d'abord le jaune local : la VSC si la voiture ne repart pas
    /* sous neutralisation, la zone la prolonge tant qu'il reste du travail sur la piste (épave, voiture arrêtée, débris) ; audit 7 : plus pendant que
       les commissaires rentrent à pied à leur poste (avant, la voiture de sécurité attendait leur retour : 110 à 160 s de neutralisation) */
    if (R.flag === 'yellow') { if ((want === 'sc' || z.flag === 'sc') && (z.work !== false || stoppedOn > 0)) prev.call(G); z.flag = want === 'sc' ? 'sc' : z.flag === 'none' ? 'local' : z.flag; return; }
    const E = Rules.era(G);
    if (G.noSC) { if (stoppedOn >= 4) G.redCheck(); want = 'local'; }          // avant les voitures de sécurité : jaune local, ou drapeau rouge
    else if (E && !E.vsc && want === 'vsc') want = et > 12 ? 'sc' : 'local';          // pas encore de voiture virtuelle : la vraie, si l'épave reste là
    if (want === 'sc' && z.flag !== 'sc') {
      const before = R.flag; prev.call(G);                                                      // voiture de sécurité (règles d'origine : pas dans la bagarre du départ, drapeau rouge si besoin)
      if (R.flag === 'yellow' && before !== 'yellow') { z.flag = 'sc'; stopVSC(G, true); return; }
      want = grp === 'road' && !(E && !E.vsc) ? 'vsc' : 'local';                                                // refusée (départ) : on reste en jaune local
    }
    if (want === 'vsc' && G.time - R.greenTime > 8) { z.flag = 'vsc'; startVSC(G); return; }
    if (z.flag === 'none') {
      z.flag = 'local';
      const p = G.player; if (p && !p.gone && Math.abs(Track.wrapDelta(z.s, p.pj.s)) < 900 && !z.cars.includes(p)) G.toast(T('Drapeau jaune local : ralentis, pas de dépassement dans la zone'), 2000);
    }
  }
  /* ---------- voiture de sécurité virtuelle ---------- */
  const vscSpeed = (G) => { const v = G.cars.filter((c) => !c.absent && !c.gone && c.P).map((c) => c.P.vMax).sort((a, b) => a - b); return Math.max(14, 0.5 * (v[v.length >> 1] || 60)); };
  function startVSC(G) {
    if (vsc) { vsc.end = -1; return; }
    vsc = { t: 0, end: -1, v: vscSpeed(G) }; G.race.vsc = true; G.stats.cautions++;
    G.flagBanner = { txt: T('VOITURE DE SÉCURITÉ VIRTUELLE'), cls: 'yel', until: G.time + 2.6 }; G.detail(T('VSC : vitesse limitée sur tout le circuit, dépassements interdits'), 2600); VscDelta.start(G); Sound.horn();
  }
  function stopVSC(G, silent) {
    if (!vsc) return; vsc = null; G.race.vsc = false; Caution.cap = 0;
    if (silent) VscDelta.off(G); else { VscDelta.end(G); G.clearYellow(); }
  }
  /* ---------- chaque image ---------- */
  function update(G, dt) {
    meshes(G); const R = G.race;
    FX.keep = R.state === 'green' && (G.curDisc || DISC.stock).id !== 'derby' && !(G.special && G.special.id === 'tuto');          // règles simples aussi : pas de drapeau (zone « none »), mais les commissaires balaient quand la piste est libre
    if (R.state !== 'green' && R.state !== 'finished') { if (zones.length) clear(G); return; }
    // débris au repos sur la piste : une zone pour les ramasser
    if ((scanT += dt) > 0.5) {
      scanT = 0; scanLitter(G);
      for (const p of Parts.list()) {
        if (!p.rest || p.zone) continue; const q = Track.project(p.x, p.z, {}, null, p.y);
        if (Math.abs(q.lat) > Track.HW + 3) { p.zone = -1; continue; }
        const fake = { pj: { s: q.s, lat: q.lat }, absent: false }, z = report(G, fake, 'debris', 0); if (!z) continue;
        p.zone = z; p.lat = q.lat; z.parts.push(p); decide(G, z, prevIncident);
      }
    }
    let flagI = 0, fi = 0, bi = 0, anyVsc = false;
    for (let i = zones.length - 1; i >= 0; i--) {
      const z = zones[i]; z.t += dt;
      if (!z.end && (Math.floor(z.t) !== Math.floor(z.t - dt))) decide(G, z, prevIncident);          // une voiture immobilisée trop longtemps : on monte d'un cran
      // commissaires : jobs = épaves à dégager, débris à ramasser
      const jobs = [];
      for (const c of z.cars) if (!c.gone && !c.pit && (c.out || ((c.stillT || 0) > 3 && !G.human(c)) || (c === G.player && (c.stillT || 0) > 4 && onTrack(c)))) jobs.push({ car: c });
      for (const p of z.parts) if (p.on && p.zone === z) jobs.push({ part: p });
      for (const cl of clusters(z)) jobs.push({ sweep: cl });
      for (const m of z.crew) work(G, z, m, jobs, dt);
      const busy = z.crew.some((m) => m.st !== 'home'), live = z.cars.some((c) => !c.gone && !c.out && (c.stillT || 0) > 1 && near(z, c.pj.s, 60)) || jobs.length > 0;
      z.work = live;
      z.calm = live || busy ? 0 : z.calm + dt;
      if (!z.end && z.calm > 4 && z.t > 6) z.end = z.t;
      if (z.end && z.t - z.end > 2.5) { for (const p of z.parts) if (p.zone === z) p.zone = -1; zones.splice(i, 1); continue; }
      if (z.flag === 'vsc' && !z.end) anyVsc = true;
      // dessin : poste (drapeau jaune agité) + commissaires à pied
      if (body) {
        const wave = z.flag !== 'none' && !z.end, pa = Math.sin(G.time * 7 + i) * 0.9;
        const py = z.post.y || 0;
        if (fi < MAXF) {          // au poste : face à la piste, il agite le drapeau bras levé
          const yaw = Math.atan2(G.camera.position.x - z.post.x, G.camera.position.z - z.post.z), sw = Math.sin(G.time * 7 + i);
          man(fi, z.post.x, py, z.post.z, yaw, { lL: 0.06, lR: -0.06, aL: -0.25, aR: wave ? -2.75 + 0.3 * sw : -0.3, eL: 0.4, eR: wave ? 0.2 : 0.3, out: wave ? 0.25 : 0.1, look: wave ? -0.15 : 0 }); fi++;
        }
        if (wave && flagI < flag.count) { Q.setFromAxisAngle(Y, z.postYaw + pa); M.compose(V.set(z.post.x, py + 1.9 + Math.sin(G.time * 7 + i) * 0.25, z.post.z), Q, S1); flag.setMatrixAt(flagI++, M); }
        for (const m of z.crew) {
          if (fi >= MAXF) break; const walk = m.st === 'go' || m.st === 'back', bob = walk ? Math.abs(Math.sin(G.time * 9 + m.ph)) * 0.08 : m.st === 'work' ? Math.abs(Math.sin(G.time * 5 + m.ph)) * 0.05 : 0;
          m.ow = clamp((m.ow || 0) + (m.st === 'home' ? dt : -dt) / 1.2, 0, 1); const w = m.ow; let mx = m.x + (m.ox || 0) * w, mz = m.z + (m.oz || 0) * w;          // il quitte sa place d'attente (place) et y revient en douceur
          const sw = m.job && m.job.sweep; let gy = (m.gy || 0) * (1 - w) + (m.oy || 0) * w; if (w < 1) { lieu = z.s; pose(mx, mz, gy); mx = PO.x; mz = PO.z; gy = PO.y; }
          Q.setFromAxisAngle(Y, m.yaw || 0); const bend = m.st === 'work' ? (sw ? 0.18 : 0.45) : 0;
          /* marche (ou course quand il traverse) ; au travail : penché, il ramasse (bras qui vont et viennent) ou balaie (mains sur le manche) */
          const g = Fig.gait(G.time * (m.run ? 12 : 8.5) + m.ph, walk ? (m.run ? 0.75 : 0.5) : 0), wk = m.st === 'work', pk = wk && !sw ? Math.sin(G.time * 5 + m.ph) : 0;
          man(fi, mx, gy + (walk ? g.bob : 0), mz, m.yaw || 0, wk
            ? (sw ? { lean: bend, lL: -0.15, lR: 0.25, aL: -0.75, aR: -0.45, eL: 0.7, eR: 0.5 } : { lean: bend + 0.25, plant: true, lL: -0.75, kL: 1.05, lR: 0.1, kR: 0.75, aL: -1.25 + 0.35 * pk, aR: -1.25 - 0.35 * pk, eL: 0.2, eR: 0.2, look: 0.3 })
            : sw ? { lL: g.lL, lR: g.lR, aL: g.aL, aR: -0.6, eR: 0.9 } : { lL: g.lL, lR: g.lR, aL: g.aL, aR: g.aR });
          if (sw && bi < MAXF) {          // balai : il balaie (va-et-vient) au travail, le porte sinon
            const swing = m.st === 'work' ? Math.sin(G.time * 7 + m.ph) * 0.55 : 0.25;
            Q.setFromAxisAngle(Y, (m.yaw || 0) + swing); M.compose(V.set(mx, gy + bob, mz), Q, S1); broomH.setMatrixAt(bi, M); broomB.setMatrixAt(bi, M); bi++;
          }
          fi++;
        }
      }
    }
    if (body) { for (let k = fi; k < MAXF; k++) Fig.off(Fig.RANGES.marshal[0] + k); Fig.flush(); for (let k = bi; k < MAXF; k++) { broomH.setMatrixAt(k, ZERO); broomB.setMatrixAt(k, ZERO); } for (let k = flagI; k < flag.count; k++) flag.setMatrixAt(k, ZERO); flag.instanceMatrix.needsUpdate = broomH.instanceMatrix.needsUpdate = broomB.instanceMatrix.needsUpdate = true; }
    // VSC : vitesse limitée tant qu'une zone le demande, puis « fin de VSC » et drapeau vert
    if (vsc) {
      vsc.t += dt; if (R.flag === 'yellow' || R.red) { stopVSC(G, true); }
      else {
        Caution.cap = vsc.v; VscDelta.tick(G, dt, vsc.v);
        if (!anyVsc && vsc.end < 0 && vsc.t > 10) { vsc.end = vsc.t; G.flagBanner = { txt: T('FIN DE LA VSC'), cls: 'yel', until: G.time + 2.4 }; }
        if (anyVsc) vsc.end = -1;
        if (vsc.end >= 0 && vsc.t - vsc.end > 3) stopVSC(G, false);
      }
    }
    // jaune local : les IA ralentissent dans la zone (pas pour le derby : c'est le principe)
    const D = G.curDisc || DISC.stock, slow = D.id !== 'derby' && R.flag !== 'yellow' && !R.red && !R.single && !vsc;
    { const p = G.player, z = slow && p && !p.gone && zoneAt(p.pj.s); if (z) { const v = Math.hypot(p.vx, p.vz), cap = Math.max(14, 0.72 * (p.P ? p.P.vMax : 60)); if (v > cap * 1.08) { p._yelT = (p._yelT || 0) + dt; if (p._yelT > 1.2 && !p._yelPen) { p._yelPen = true; Rules.penalize(G, p, 'yellow', { k: 5 }); G.toast(T('Jaune local traversé trop vite : pénalité'), 2800); } } else p._yelT = 0; } else if (p) { p._yelT = 0; p._yelPen = false; } }          // A36 : le joueur aussi doit ralentir en jaune local
    for (const c of G.cars) {
      if (!c.ai || c.gone || c.absent) continue;
      const z = slow && zoneAt(c.pj.s);
      if (z) { c.capV = Math.max(12, 0.72 * (c.P ? c.P.vMax : 60)); c._zcap = true; }
      else if (c._zcap) { c._zcap = false; if (R.flag !== 'yellow' && !R.red && !R.single) c.capV = 0; }
    }
  }
  /* un commissaire : va au travail le plus proche, s'en occupe, revient à son poste */
  /* audit 7 : débris de carrosserie (petits morceaux, 06-fx.js) restés sur la piste : un tas d'au moins 4 morceaux (ou un gros) ouvre un secteur
     en jaune local et un commissaire vient le balayer vers le bord ; quelques miettes isolées disparaissent comme avant */
  function scanLitter(G) {
    const L = FX.litter(); if (!L.length) return;
    for (const p of L) {
      if (p.zone) continue;
      if (Math.abs(p.lat) > Track.HW + 0.3) { p.hold = false; p.life = Math.min(p.life, 20); continue; }
      const grp = L.filter((o) => !o.zone && Math.abs(Track.wrapDelta(o.s, p.s)) < 12 && Math.abs(o.lat) <= Track.HW + 0.3);
      const zNear = zones.find((q) => !q.end && near(q, p.s, 150));
      if (grp.length >= 4 || grp.some((o) => o.sx >= 0.5) || zNear) {
        let z = zNear; if (!z) { z = report(G, { pj: { s: p.s, lat: p.lat }, absent: false }, 'litter', 0); if (!z) continue; decide(G, z, prevIncident); }
        for (const o of grp) o.zone = z; z.litter = true; z.calm = 0;
      } else if (p.holdT > 4) { p.hold = false; p.life = Math.min(p.life, 6 + Game.srand() * 4); }
    }
  }
  /* tas de débris d'une zone (rayon 4 m), au plus 4 */
  function clusters(z) {
    if (!z.litter) return [];
    const L = FX.litter().filter((p) => p.zone === z), out = [];
    for (const p of L) {
      if (out.some((c) => (c.x - p.x) ** 2 + (c.z - p.z) ** 2 < 16)) continue;
      const g = L.filter((o) => (o.x - p.x) ** 2 + (o.z - p.z) ** 2 < 16), n = g.length;
      out.push({ x: g.reduce((a, o) => a + o.x, 0) / n, z: g.reduce((a, o) => a + o.z, 0) / n, s: p.s, lat: g.reduce((a, o) => a + o.lat, 0) / n, n });
      if (out.length >= 4) break;
    }
    return out;
  }
  /* la voie est-elle libre en s pendant `secs` secondes ? (aucune voiture en course n'arrive) */
  function clearFor(G, s, secs) {
    for (const c of G.cars) { if (c.gone || c.out || c.pit || c.absent) continue; const d = Track.wrapDelta(s, c.pj.s), v = Math.hypot(c.vx, c.vz); if (d > -6 && d < v * secs + 12) return false; }
    return true;
  }
  const _mp = {}; let lieu = null;          // lieu : abscisse de la zone où l'on travaille, pour rester au bon étage
  const ground = (x, zz) => { Track.project(x, zz, _mp, Track.etages ? lieu : null); return { s: _mp.s, lat: _mp.lat, y: Track.heightAt(_mp.bank, _mp.lat) + Track.elevAt(_mp.s) }; };
  const same = (a, b) => (a.car ? a.car === b.car : a.part ? a.part === b.part : !!(a.sweep && b.sweep) && (a.sweep.x - b.sweep.x) ** 2 + (a.sweep.z - b.sweep.z) ** 2 < 25);
  /* temps qu'il faut pour courir jusqu'à l'abri le plus proche (mur ou bas-côté intérieur) depuis ce point de la piste, plus une marge.
     Audit 7 : sans drapeau (règles simples) les voitures arrivent à pleine vitesse ; avec un délai fixe de 2,2 s, un commissaire au milieu
     d'un ovale de 24 m de large n'avait pas le temps de rejoindre le bord (une voiture est passée à 0,6 m) */
  const refugeT = (g) => { const inn = Math.min((Track.innerAt ? Track.innerAt(g.s) : Track.infLat) - 0.6, Track.HW + 2.8), out = Track.wallLat + 0.6; return Math.min(Math.abs(g.lat - inn), Math.abs(g.lat - out)) / 5.5 + 1.2; };
  /* un commissaire : va au travail le plus proche, s'en occupe, revient à son poste. Sur la piste, il attend un trou dans le trafic
     et se met à l'abri si une voiture arrive (audit 7 : avant, ils marchaient au milieu des voitures lancées) */
  function work(G, z, m, jobs, dt) {
    lieu = z.s;
    if (m.st === 'home' || m.st === 'back') {
      const j = jobs.find((q) => !z.crew.some((o) => o !== m && o.job && same(o.job, q)));
      if (j) { m.job = j; m.st = 'go'; }
    }
    if (m.job && (m.job.car ? m.job.car.gone || m.job.car.pit : m.job.part ? !m.job.part.on || m.job.part.zone !== z : false)) { m.job = null; m.st = 'back'; }
    const o = m.job && (m.job.car || m.job.part || m.job.sweep);
    m.run = false;
    if ((m.st === 'go' || m.st === 'wait' || m.st === 'dodge') && o) {
      const dx = o.x - m.x, dz = o.z - m.z, d = Math.hypot(dx, dz), off = m.job.car ? 2.6 : m.job.sweep ? 0.9 : 0.6;
      m.tx = o.x - dx / (d || 1) * off; m.tz = o.z - dz / (d || 1) * off;
      const tg = ground(m.tx, m.tz), onT = Math.abs(tg.lat) < Track.HW + 0.8, gm0 = ground(m.x, m.z), dS = Track.wrapDelta(tg.s, gm0.s);
      if (Math.abs(dS) > 10 && m.st !== 'dodge') {          // loin du travail : on longe la piste par l'extérieur de son côté, en suivant les virages (audit 7 : ils marchaient au bord de la piste sur 200 m)
        const inn = Math.min((Track.innerAt ? Track.innerAt(gm0.s) : Track.infLat) - 0.6, Track.HW + 2.8), out = Track.wallLat + 0.6;
        const ref = Math.abs(gm0.lat) < Track.HW + 0.8 ? (Math.abs(gm0.lat - inn) < Math.abs(gm0.lat - out) ? inn : out) : gm0.lat > 0 ? inn : out, e = at(gm0.s + Math.sign(dS) * Math.min(Math.abs(dS), 12), ref);
        m.tx = e.x; m.tz = e.z; m.run = Math.abs(gm0.lat) < Track.HW + 0.8; if (m.st === 'wait') m.st = 'go';
      } else if (onT && !clearFor(G, tg.s, Math.max(m.st === 'dodge' ? 5 : 4, refugeT(tg) + (m.st === 'dodge' ? 3 : 2.5), Math.hypot(m.tx - m.x, m.tz - m.z) / 4.6 + refugeT(tg)))) {          // (le temps d'y aller compte aussi : depuis l'autre bord, il faut traverser)          // une voiture arrive : on attend au bord, à la hauteur du travail
        /* audit 7 : au bord où il se trouve (avant : celui du travail, quitte à traverser la piste devant les voitures) ; sur la piste : au plus près, en courant */
        const gm = ground(m.x, m.z), inn = Math.min((Track.innerAt ? Track.innerAt(gm.s) : Track.infLat) - 0.6, Track.HW + 2.8), out = Track.wallLat + 0.6;
        const ref = Math.abs(gm.lat) < Track.HW + 0.8 ? (Math.abs(gm.lat - inn) < Math.abs(gm.lat - out) ? inn : out) : gm.lat > 0 ? inn : out, e = at(tg.s, ref);          // contre le mur, ou sur le bas-côté intérieur
        m.tx = e.x; m.tz = e.z; m.run = Math.abs(gm.lat) < Track.HW + 0.8; if (m.st === 'go') m.st = 'wait';
      } else if (m.st === 'wait' || m.st === 'dodge') m.st = 'go';
    }
    if (m.st === 'back') {          // retour au poste : s'il faut traverser la piste et qu'une voiture arrive, d'abord à l'abri au bord le plus proche (audit 7 : ils rentraient en marchant au milieu des voitures)
      m.tx = m.hx; m.tz = m.hz;
      const g = ground(m.x, m.z), hg = ground(m.hx, m.hz), E = Track.HW + 0.8, sd = (l) => (l > E ? 1 : l < -E ? -1 : 0);
      if ((sd(g.lat) === 0 || sd(g.lat) !== sd(hg.lat)) && !clearFor(G, g.s, Math.abs(hg.lat - g.lat) / 2.6 + 1.5)) {
        if (Math.abs(g.lat) < Track.HW + 2.5) { const inn = Math.min((Track.innerAt ? Track.innerAt(g.s) : Track.infLat) - 0.6, Track.HW + 2.8), out = Track.wallLat + 0.6, e = at(g.s, Math.abs(g.lat - inn) < Math.abs(g.lat - out) ? inn : out); m.tx = e.x; m.tz = e.z; m.run = sd(g.lat) === 0; }          // sur la piste ou trop près du bord : à l'abri
        else { m.tx = m.x; m.tz = m.z; }          // à l'abri : on attend un trou
      }
    }
    const sp = m.run ? 5.5 : m.st === 'go' ? 4.6 : m.st === 'dodge' ? 5.5 : m.st === 'wait' ? 3 : m.st === 'back' ? 2.6 : 0;          // ils courent vers l'incident, rentrent en marchant
    if (sp) {
      const dx = m.tx - m.x, dz = m.tz - m.z, d = Math.hypot(dx, dz);
      if (d > 0.05) m.yaw = Math.atan2(dx, dz);
      if (d < 0.3) { if (m.st === 'go') { m.st = 'work'; if (!(m.job && m.job.sweep && m.job.sweep.t)) m.t = 0; m.stroke = 0; } else if (m.st === 'back' && m.tx === m.hx && m.tz === m.hz) m.st = 'home'; }
      else { const k = Math.min(1, sp * dt / d); m.x += dx * k; m.z += dz * k; }
      const g = ground(m.x, m.z); m.gy = g.y;
    }
    if (m.st === 'work') {
      m.t += dt; const j = m.job;
      if (!j) { m.st = 'back'; return; }
      const g = ground(m.x, m.z);
      if (Math.abs(g.lat) < Track.HW + 0.8 && !clearFor(G, g.s, Math.max(2.2, refugeT(g)))) { m.st = 'dodge'; return; }          // à l'abri ! (assez tôt pour atteindre le bord en courant)
      if (j.sweep) {          // coups de balai : les débris glissent vers le bord, le commissaire suit
        const q = j.sweep; m.stroke += dt; q.t = (q.t || 0) + dt;
        if (m.stroke > 0.7) {
          m.stroke = 0; const left = FX.sweep(q.x, q.z, 3.6, dt);
          const L = FX.litter().filter((p) => p.zone === z && (p.x - q.x) ** 2 + (p.z - q.z) ** 2 < 16);
          if (!left || !L.length || q.t > 20) { m.job = null; m.st = 'back'; return; }
          q.x = L.reduce((a, p) => a + p.x + (p.pvx || 0) * (p.push ? 1 : 0), 0) / L.length; q.z = L.reduce((a, p) => a + p.z + (p.pvz || 0) * (p.push ? 1 : 0), 0) / L.length;
          m.st = 'go';          // il avance avec le tas
        }
        Track.frame(g.s, fr); const side = g.lat >= 0 ? 1 : -1; m.yaw = Math.atan2(fr.lx * side, fr.lz * side);
        return;
      }
      const ob = j.car || j.part; m.yaw = Math.atan2(ob.x - m.x, ob.z - m.z);
      if (j.part && m.t > 2.4) { Parts.remove(j.part); m.job = null; m.st = 'back'; }          // débris ramassé
      if (j.car && m.t > 5) {
        const c = j.car;
        if (!c.pit && (c.out || (!G.human(c) && (c.stillT || 0) > 3))) G.tow(c);          // pas une voiture arrêtée à son stand                           // épave évacuée (la dépanneuse / la grue)
        m.job = null; m.st = 'back';
      }
    }
  }
  function zoneAt(s) { for (const z of zones) if (!z.end && z.flag !== 'none' && z.flag !== 'sc') { const d = Track.wrapDelta(s, z.s); if (d > -150 && d < 40) return z; } return null; }
  function clear(G) { zones.length = 0; scanT = 0; if (vsc) { vsc = null; G.race.vsc = false; VscDelta.off(G); } }          // scanT : la recherche de débris repart du même pas (même graine = même course)

  /* ---------- dépassements sous jaune (le joueur) ---------- */
  const prevRel = new Map(), pend = [];
  function legal(G, c) {
    if (!c || c.gone || c.out || c.absent || c.pit || c.finished) return false;
    if (Math.hypot(c.vx, c.vz) < 9 || (c.stillT || 0) > 0.3 || c.dmg >= 70) return false;              // accidentée, arrêtée, au ralenti
    if (Math.abs(c.pj.lat) > Track.apronLat + 0.5 || Track.inPit(c.pj.s, c.pj.lat)) return false;      // hors piste ou aux stands
    for (const z of zones) if (z.cars.includes(c) && !z.end) return false;                              // impliquée dans l'incident
    return true;
  }
  function passCheck(G, dt) {
    const R = G.race, p = G.player;
    const sc = R.flag === 'yellow' && R.cphase && !R.formation, z = zoneAt(p.pj.s), D = G.curDisc || DISC.stock;
    const run = R.state === 'green' && !p.pit && !p.out && !p.gone, active = run && (sc || !!vsc || (z && D.id !== 'derby'));
    if (!run) { prevRel.clear(); pend.length = 0; return; }
    if (!active) prevRel.clear();          // audit 7 : hors du secteur, plus de contrôle… mais une place à rendre le reste (avant, sortir du secteur effaçait tout : doubler juste avant la fin du jaune n'était jamais puni)
    if (active) for (const c of G.cars) {
      if (c === p) continue;
      if (!legal(G, c) || Math.abs(Track.wrapDelta(c.pj.s, p.pj.s)) > 60) { prevRel.delete(c); continue; }
      const tol = R.rolling || R.cphase === 'restart' ? 7 : 5, was = prevRel.get(c), rel = c.dist > p.dist + tol ? 1 : c.dist < p.dist - tol ? -1 : was || (c.dist > p.dist ? 1 : -1); prevRel.set(c, rel);          // marge : rouler côte à côte (ou se ranger en double file) n'est pas doubler ; audit 7 : une longueur de voiture (5 m, avant 2,5 m : deux voitures côte à côte qui se décalaient déclenchaient « rends la place ») ; et passer une voiture qui roule à moins de 60 % de ta vitesse (en difficulté) est permis
      if (was === 1 && rel === -1 && !pend.some((q) => q.c === c) && Math.hypot(c.vx, c.vz) > 0.6 * Math.hypot(p.vx, p.vz)) { pend.push({ c, t: 0 }); G.toast(T(R.rolling ? 'Dépassement interdit avant le départ : rends la place à {n} !' : 'Dépassement sous drapeau jaune : rends la place à {n} !', { n: c.name }), 2400); }
    }
    for (let i = pend.length - 1; i >= 0; i--) {          // chaque voiture doublée à tort : 6 s pour rendre la place
      const q = pend[i]; q.t += dt;
      if (!legal(G, q.c) || q.c.dist > p.dist) pend.splice(i, 1);                                          // place rendue, ou la voiture s'est arrêtée / est rentrée
      else if (q.t > 6) { pend.splice(i, 1); Rules.penalize(G, p, 'yellow'); pend.length = 0; break; }   // une seule pénalité à la fois
    }
  }
  return { clearFor, report, decide, pose, update, passCheck, group, zoneAt, clear, get zones() { return zones; }, get vsc() { return vsc; },
    fbState: () => ({ zones, vsc, scanT, prevRel, pend }), fbSet(o) { vsc = o.vsc; scanT = o.scanT; } };          // flashback (15zzl-flashback.js)
})();
let prevIncident = null;

/* ---------- branchements ---------- */
{
  const G = Game;
  prevIncident = G.incident;
  /* incident(voiture, nature, choc) : crash (choc ≥ 13 m/s), out (voiture hors d'usage), stopped (arrêtée sur la piste) */
  G.incident = function (car, kind, vn, other) {
    if (!car) return prevIncident.call(this);
    const z = Incidents.report(this, car, kind || 'crash', vn || 0); if (other && z) Incidents.report(this, other, kind || 'crash', vn || 0);
    if (z) Incidents.decide(this, z, prevIncident); else if (this.race.flag === 'yellow') prevIncident.call(this);
  };
  Rules.yellowPass = function (G2, dt) { Incidents.passCheck(G2, dt); };
  G.incStep = function (dt) { try { Incidents.update(this, dt); if (!this.paused) Cones.update(dt, this.cars); } catch (e) { if (!this._incErr) { this._incErr = 1; console.warn(e); } } };          // cônes renversés (04g-barriers.js)
  /* nouvelle course : incidents effacés, cônes relevés (R4 : au début de Game.startRace) */
  /* bandeau du haut : jaune local près de soi, VSC */
  G.incHud = function () {          // R8 : appelé par Game.updateHud
    const R = this.race, p = this.player; if (!p || R.state !== 'green') return;
    const md = $('mode'), ff = $('flagFrame'); if (!md) return;
    let txt = null;
    if (R.flag === 'yellow' && R.cphase && R._frozen) txt = T(R._controlled ? 'NEUTRALISATION CONTRÔLÉE' : 'ORDRE GELÉ') + (R._pitPhase === 'closed' ? ' · ' + T('STANDS FERMÉS') : R._pitPhase === 'lead' ? ' · ' + T('STANDS : TOUR DU LEADER') : R._pitPhase === 'all' ? ' · ' + T('STANDS OUVERTS') : '');
    else if (Incidents.vsc) txt = T('VSC');
    else if (R.flag !== 'yellow') { const z = Incidents.zoneAt(p.pj.s + 120) || Incidents.zoneAt(p.pj.s); if (z) txt = T('JAUNE LOCAL'); }
    if (txt) { if (md._v !== txt) { md._v = txt; md.textContent = txt; } md.classList.add('yel'); if (ff) ff.classList.toggle('on', !!Incidents.vsc); }
  };
}

'use strict';
/* =====================================================================
   9. JEU : course, boucle, HUD, adaptation de la résolution
   ===================================================================== */
const Game = {
  time: 0, paused: false, cars: [], player: null, order: [], hudT: 0, towerT: 0, resT: 0, fps: 60, rng: Math.random, seed: 0,
  race: { state: 'grid', t: 0, goTime: CFG.race.goTime, laps: CFG.race.laps, finishCount: 0, greenTime: 0, endT: -1, flag: 'green', flagT: 0, clearT: 0, noTrigT: 0 },
  stats: { mistakes: 0, impacts: 0, heavy: 0, cautions: 0, tows: 0, outs: 0, pits: 0 }, flagBanner: null, pitReq: false,
  profile: null, root: null, career: null, mode: 'quick', venue: null, panelOpen: false, storyOpen: false, hubOpen: false, newcOpen: false, seasonOpen: false, calibOpen: false, careersOpen: false, setupOpen: false, plan: { comp: 1, fuel: 0, df: 0, press: 0 }, ncLevel: 1, calibBack: null, sponsors: [], passes: 0, passCool: {}, ahead: null, report: null, raceSpent: 0, titleOpen: false, settingsOpen: false, howOpen: false,
  perf: { acc: 0, n: 0, good: 0, ratio: 1, min: 0.55, max: 1, adaptive: true },
  rand() { return this.rng(); },
  srand() { return this.simRng ? this.simRng() : Math.random(); },          // hasard de la simulation (pannes, débris, cônes, commissaires, mini-jeu des stands) : sa propre suite, tirée de la graine (plan 2027, lot 2)

  init() {
    this.fond = !/[?&]menu=0/.test(location.search);          // le jeu s'ouvre sur un menu : ni piste ni carrosseries à construire (prepare)
    try {
      /* Ultra bas : pas d'anticrénelage sur l'image (environ un quart du temps de dessin en moins) ; il ne se choisit qu'à la création
         du contexte, donc d'après le niveau enregistré (15zzq-ultrabas.js prévient quand un changement attend le prochain lancement) */
      let aa = true; try { Save.load(); aa = !Gfx.conf(Save.opt).ultra; } catch (e) { aa = true; }
      this.renderer = new THREE.WebGLRenderer({ antialias: aa, powerPreference: 'high-performance' });
    } catch (err) { fatal("WebGL n'est pas disponible sur cet appareil / navigateur."); return false; }
    this.perf.max = this.perf.ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(this.perf.ratio);
    $('stage').appendChild(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xcfe9f7);
    this.scene.fog = new THREE.Fog(0xcfe9f7, 700, 2900);
    this.camera = new THREE.PerspectiveCamera(70, 1, 0.5, 4500);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8ea083, 0.78 * LUX); this.scene.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xfff1d8, 0.62 * LUX); sun.position.set(-250, 400, 180); this.scene.add(sun);
    this.envGroup = new THREE.Group(); this.scene.add(this.envGroup); if (!this.fond) { Track.configure(TRACKS.inter); buildWorld(this.envGroup); } this.sky = buildSky(this.scene); this.clouds = buildClouds(this.sky); this.trackId = this.fond ? null : Track.id; Night.init(this.scene, CFG.race.cars + 2); Rain.init(this.scene);     // le décor de la piste est reconstruit à chaque changement de circuit

    // ombres : un seul objet instancié pour toutes les voitures
    this.blobs = new THREE.InstancedMesh(blobGeo, blobMat, CFG.race.maxCars);          // une place par voiture possible : au-delà, la carte graphique lit la mémoire voisine (voile sombre sur le ciel)
    this.blobs.frustumCulled = false; this.blobs.count = 0; this.scene.add(this.blobs);
    FX.add(this.scene); PitCrew.add(this.scene); Parts.add(this.scene); if (!this.fond) PaceCar.init(this.scene);

    this.root = Save.load(); this.linkCareer(); this.profile = this.root; ChaseCam.mode = this.profile.opt.cam;
    this.player = new Car({ id: 0, num: 24, name: 'Toi', tag: 'TOI', color: 0xffc400, accent: 0x161b2e, vide: this.fond });
    const myName = () => (this.mode === 'career' && this.career && this.career.started ? Patron.ace(this.career) || (this.career.driver && this.career.driver.name) || '' : '') || (typeof Online !== 'undefined' ? (Online.me && Online.me.name) || (Online.guest && Online.guest.name) || '' : '');          // B6 : le pseudo choisi à l'accueil suit partout
    Object.defineProperty(this.player, 'name', { get: () => this.player.rjNm || (Duo.on ? T('Joueur {n}', { n: 1 }) : myName() || T('Toi')), configurable: true }); Object.defineProperty(this.player, 'tag', { get: () => (Duo.on ? 'J1' : nomCourt(myName()).slice(0, 3).toUpperCase() || T('TOI')), configurable: true });      // le nom du joueur suit la langue
    const raw = { steer: 0, thr: 0, brk: 0 }, assisted = { steer: 0, thr: 0, brk: 0 };
    this.playerCtrl = (car, dt) => {
      const R = this.race;
      if (R.state === 'menu' || R.state === 'grid' || R.state === 'countdown' || (R.state === 'qualy' && this.qualy && (this.qualy.phase === 'over' || this.qualy.phase === 'break' || this.qualy.phase === 'garage'))) { car.thr = 0; car.brk = 0; car.steer = 0; Assist.reset(); return; }   // départ verrouillé (et pendant l'écran de la grille après les qualifications)
      const I = Input.state;
      raw.steer = I.steer * Miroir.s; raw.brk = I.brake; raw.thr = (this.profile.opt.autogas || (this.profile.opt.onehand && I.touch)) && !I.brake ? 1 : I.throttle;
      Assist.apply(car, raw, dt || 1 / 60, assisted);
      const v = Math.hypot(car.vx, car.vz), tau = PH.steerTau + PH.steerTauV * clamp(v / 70, 0, 1);
      PitPlay.limit(car, assisted);
      car.thr = assisted.thr; car.brk = assisted.brk; car.hb = car.P.drift ? I.hand : 0; car.steer += (assisted.steer - car.steer) * (1 - Math.exp(-(dt || 1 / 60) / tau));
      if (R.state === 'green' && car._lD > 0 && this.time - R.greenTime < car._lD) car.thr = 0;          // audit 8 : départ assisté, accélérateur gardé pendant les feux
      if (car._bh && R.state === 'green') {          // audit 8 : frein + gaz tenus aux feux (15zk) : la voiture attend qu'on lâche le frein
        if ((I.brake || 0) > 0.5 && this.time - R.greenTime < 3) { car.thr = 0; car.brk = 0; car.hold = true; } else { car.hold = false; car._bh = false; }
      }
      if (car._rxOn && R.state === 'green' && car._rx == null) {          // audit 8 : temps de réaction à l'extinction des feux (gaz sans frein)
        const el = this.time - R.greenTime;
        if (((I.throttle || 0) > 0.3 && (I.brake || 0) < 0.5) || el > 3) {
          const rx = car._rx = Math.max(el, car._lD || 0); car._rxOn = false;
          if (el <= 3) { const q = rx < 0.2 ? 'Départ canon' : rx < 0.3 ? 'Bon départ' : rx < 0.45 ? 'Départ correct' : 'Départ lent'; this.flagBanner = { txt: T('RÉACTION {t} s · {q}', { t: rx.toFixed(2).replace('.', I18N.lang === 'en' ? '.' : ','), q: T(q) }), cls: rx < 0.3 ? 'go' : 'yel', until: this.time + 2.6 }; }
        }
      }
    };
    this.player.ctrl = this.playerCtrl;
    this.addCar(this.player);
    for (let i = 0; i < CFG.race.maxCars - 1; i++) {
      const L = LIVERIES[i % LIVERIES.length];
      const car = new Car({ id: i + 1, num: L[2], name: L[3], tag: L[3].slice(0, 3).toUpperCase(), color: L[0], accent: L[1], vide: this.fond });
      car.ctrl = (c, dt) => AI.control(c, dt, this);
      this.addCar(car);
    }

    Input.setKeys(Save.keys); Object.assign(Input.padMap, Save.pad);
    Input.init(); Volant.init(); MiniMap.init(); Sound.setVolume(volOf(this.profile.opt.vol, 60));
    window.addEventListener('pointerdown', Sound.gesture, { capture: true, passive: true });
    document.addEventListener('pointerdown', (e) => { const b = e.target && e.target.closest ? e.target.closest('.btn,.chip,.opt,.kcard,.buy') : null; if (b) Sound.beep(b.classList.contains('btn') ? 740 : 880, 0.045, 0.06, 'triangle'); }, { passive: true }); window.addEventListener('keydown', Sound.gesture, { capture: true });   // navigateurs : l'audio démarre après un geste
    Input.on('camera', () => {
      if (Replay.on.v) return this.replayCam();
      if (Photo.on) return;
      this.toast(T('Caméra : {n}', { n: T(ChaseCam.next()) })); this.profile.opt.cam = ChaseCam.mode; this.persist();
    });
    Input.on('reset', () => this.replacePlayer());
    Input.on('padconnect', () => { const v = Volant.invite; this.toast(v ? T('Volant reconnu. Retour de force : Réglages, Commandes') : T('Manette connectée : {n}', { n: String(Input.state.padName).slice(0, 28) }), v ? 4200 : 2200); });
    Input.on('paddisconnect', () => this.toast(T('Manette déconnectée'), 1500));
    Input.on('mirror', () => this.toggleMirror());
    Input.on('gearUp', () => this.shiftGear(1)); Input.on('gearDown', () => this.shiftGear(-1));
    Input.on('boost', () => this.boost());          // audit 8 (lot D) : DRS à la touche, mode attaque, push-to-pass (15n-race.js)
    Input.on('restart', () => this.onEnter());
    if (typeof Nav !== 'undefined') Nav.init();          // R7 : navigation des menus au clavier et à la manette (15zzg-nav.js)
    Garage.init(this);          // R11 : garage 3D (15zzj-garage.js)
    Moments.init();          // R10 : temps forts, ralenti instantané (15zzi-temps-forts.js)
    Tele.init();          // R8 : avant-course télé passable d'un appui (15zzh-tele.js)
    Input.on('pit', () => this.pitAct()); Input.on('padY', () => { if (this.pitCtx() || Duo.on || this.qualy) this.pitAct(); else Input.camera(); });
    Input.on('pause', () => {
      if (Photo.on) return this.closePhoto();
      if (Vues.on) return Vues.close();
      if (Replay.on.v) return this.closeReplay();
      if (this.storyOpen) return;
      if (this.panelOpen) return this.closePanel();
      if (this.setupOpen) return this.closeSetup();
      if (this.careersOpen) { this.hideCareers(); return this.showTitle(); }
      if (this.calibOpen) return this.closeCalib();
      if (this.settingsOpen) return this.closeSettings();
      if (this.quickOpen) return this.quickBack();
      if (this.howOpen) return this.closeHow();
      if (this.newcOpen) { this.ncBackStep(); return; }
      if (this.titleOpen || this.hubOpen || this.seasonOpen) return;
      if (this.paused && PauseMenu.back()) return;          // une question posée dans la pause : retour au menu pause
      this.setPause(!this.paused);
    });
    $('btnAgain').addEventListener('pointerdown', (e) => { e.preventDefault(); this.onAgain(); });
    $('btnGarage').addEventListener('pointerdown', (e) => { e.preventDefault(); this.resultsBack(); });
    const tap = (id, fn) => $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
    tap('tCont', () => this.titleEnter()); tap('tStory', () => this.showCareers()); tap('crBack', () => { this.hideCareers(); this.showTitle(); });
    /* la barre des menus (#mbar) : les mêmes six entrées sur l'accueil et sur Course rapide */
    for (const id of ['tHome', 'tQuick', 'tFun', 'tMulti', 'tGar', 'tSettings']) tap(id, () => this.menuGo(id));
    $('crList').addEventListener('pointerdown', (e) => { const c = e.target.closest ? e.target.closest('[data-cr]') : null; if (!c) return; e.preventDefault(); e.stopPropagation(); this.careerAct(c.dataset.cr, c.dataset.id, c); });
    tap('qkBack', () => this.quickBack());
    $('quick').addEventListener('pointerdown', (e) => { const c = e.target.closest ? e.target.closest('[data-q]') : null; if (!c) return; e.preventDefault(); this.quickAct(c.dataset.q, c); });
    $('quick').addEventListener('input', (e) => { if (e.target.id !== 'qkSkill') return; const q = Save.quick.last; q.skill = +e.target.value; const v = $('qkSkillV'); if (v) v.textContent = q.skill + ' · ' + skillName(q.skill); });
    $('quick').addEventListener('change', (e) => { if (e.target.id === 'qkSkill') { this.persist(); this.quickLevel(); } });
    tap('hubGo', () => this.hubMain()); tap('hubMenu', () => this.hubBack()); tap('hubQuit', () => this.hubQuit()); tap('hubSet', () => this.showSettings());
    tap('ncGo', () => this.ncNext()); tap('ncPrev', () => this.ncBackStep());
    $('newc').addEventListener('pointerdown', (e) => { const c = e.target.closest ? e.target.closest('[data-nc]') : null; if (!c) return; e.preventDefault(); this.newcAct(c.dataset.nc); });
    $('newc').addEventListener('input', (e) => { if (e.target.id !== 'ncSkill') return; this.nc.skill = +e.target.value; const v = $('ncSkillV'); if (v) v.textContent = this.nc.skill + ' · ' + skillName(this.nc.skill); });
    $('hub').addEventListener('pointerdown', (e) => { const t = e.target.closest ? e.target.closest('[data-ht],[data-hs],[data-hx],[data-pn]') : null; if (!t) return; e.preventDefault(); if (t.dataset.ht) this.hubGo(t.dataset.ht); else if (t.dataset.hs) { const [a, b] = t.dataset.hs.split(':'); this.hubSubTab[a] = b; this.renderHub(); $('hubBody').scrollTop = 0; } else if (t.dataset.hx) this.hubAct(t.dataset.hx, t); else this.panelAct(t.dataset.pn); });
    $('hub').addEventListener('input', (e) => { if (e.target.id !== 'hubSkill') return; this.career.skill = +e.target.value; const v = $('hubSkillV'); if (v) v.textContent = this.career.skill + ' · ' + skillName(this.career.skill); });
    $('hub').addEventListener('change', (e) => { if (e.target.id === 'hubSkill') { this.applyOptions(); this.persist(); } }); tap('ncBack', () => { if (this.nc && this.nc.edit) { this.visageFin(false); return; } this.nc = null; this.hideNewc(); this.showCareers(); });
    tap('seGo', () => this.seasonNext());          // audit 8 (lot J) : écran suivant de l'intersaison
    tap('calBack', () => this.closeCalib());
    tap('suBack', () => this.closeSetup());
    $('suRows').addEventListener('pointerdown', (e) => { const c = e.target.closest ? e.target.closest('[data-su]') : null; if (c) { e.preventDefault(); this.setupAct(c.dataset.su); } });
    $('slFile').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => this.doImport(String(r.result)); r.onerror = () => this.slotMsg(T('Fichier illisible')); r.readAsText(f); e.target.value = ''; });
    $('setNav').addEventListener('pointerdown', (e) => { const g = e.target.closest ? e.target.closest('[data-g]') : null; if (!g) return; e.preventDefault(); this.setGroup = g.dataset.g; this.setFold = ''; this.renderSettings(); $('setRows').scrollTop = 0; });
    tap('btnSetBack', () => this.closeSettings()); tap('btnHowBack', () => this.closeHow()); $('howTabs').addEventListener('pointerdown', (e) => { const c = e.target.closest ? e.target.closest('[data-hw]') : null; if (!c) return; e.preventDefault(); this.howTab = +c.dataset.hw; this.renderHow(); });
    tap('tuSkip', () => Tuto.stop(this, false)); tap('btnTuto', () => { this.closeHow(); if (this.paused) this.setPause(false); Tuto.start(this); });
    tap('qySkip', () => Qualy.finish(this, true)); tap('qrGo', () => Qualy.go(this));
    tap('btnGup', () => this.shiftGear(1)); tap('btnGdn', () => this.shiftGear(-1));
    tap('btnReplay', () => this.openReplay());
    tap('rpPlay', () => this.replayPlay()); tap('rpSpeed', () => this.replaySpeed()); tap('rpCam', () => this.replayCam()); tap('rpPrev', () => this.replayFocus(-1)); tap('rpNext', () => this.replayFocus(1)); tap('rpMkPrev', () => this.replayMark(-1)); tap('rpMkNext', () => this.replayMark(1));
    tap('rpPhoto', () => this.openPhoto(Replay.P.fcar || this.player)); tap('rpClose', () => this.closeReplay());
    $('resGains').addEventListener('pointerdown', (e) => { const x = e.target.closest ? e.target.closest('[data-hl]') : null; if (!x) return; e.preventDefault(); e.stopPropagation(); if (x.dataset.hl === 'sum') this.openSummary(); else if (x.dataset.hl === 'keep') Rejeux.keep(); else this.openMoment(x.dataset.hl); });          // R10 : résumé et temps forts
    tap('phPrev', () => this.photoTarget(-1)); tap('phNext', () => this.photoTarget(1)); tap('phClose', () => this.closePhoto());
    $('rpMarks').addEventListener('pointerdown', (e) => { const x = e.target.closest ? e.target.closest('[data-i]') : null; if (!x) return; e.preventDefault(); e.stopPropagation(); this.replayGoMark(+x.dataset.i); });
    /* replay complet au clavier : « [ » « ] » repère précédent / suivant, « , » « . » plus lent / plus vite (e.key : la touche telle qu'imprimée, AZERTY compris) */
    document.addEventListener('keydown', (e) => {
      if (!Replay.on.v || Photo.on || Replay.P.clips || e.ctrlKey || e.metaKey || e.altKey || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.nodeName) && e.target.type !== 'range')) return;
      const k = { '[': () => this.replayMark(-1), ']': () => this.replayMark(1), ',': () => this.replaySpeed(-1), '.': () => this.replaySpeed(1) }[e.key];
      if (k && !this._irq) { e.preventDefault(); k(); }
    });
    { const sk = $('rpSeek'); sk.addEventListener('pointerdown', () => { this._seeking = true; }); sk.addEventListener('pointerup', () => { this._seeking = false; }); sk.addEventListener('change', () => { this._seeking = false; });
      sk.addEventListener('input', () => Replay.seek(sk.value / 1000 * Replay.length, this));
    }
    Photo.init();          // 09d-photo.js
    $('setRows').addEventListener('change', (e) => { const r = e.target; if (r.classList && r.classList.contains('srange')) this.setOpt(r.dataset.k, +r.value); });
    $('setRows').addEventListener('input', (e) => {          // curseur : la valeur et le son suivent le doigt, la sauvegarde se fait au lâcher
      const r = e.target; if (!r.classList || !r.classList.contains('srange')) return; const k = r.dataset.k, v = clamp(Math.round(+r.value), 0, 100), row = r.closest('.srow'), lab = row && row.querySelector('.srv');
      if (lab) lab.textContent = v + (lab.textContent.indexOf('%') >= 0 ? ' %' : '');
      if (k === 'vol') Sound.setVolume(v / 100); else if (k === 'veng' || k === 'vfx' || k === 'vmus') { const o = this.profile.opt; Sound.setMix({ eng: volOf(k === 'veng' ? v : o.veng), fx: volOf(k === 'vfx' ? v : o.vfx), mus: volOf(k === 'vmus' ? v : o.vmus, 60) }); }
    });
    $('setRows').addEventListener('pointerdown', (e) => {
      const f = e.target.closest ? e.target.closest('[data-sf]') : null; if (f) { e.preventDefault(); this.foldSetting(f.dataset.sf); return; }
      const c = e.target.closest ? e.target.closest('.chip') : null; if (!c) return; e.preventDefault();
      if (c.dataset.sa) this.settingsAct(c.dataset.sa, c); else this.setOpt(c.dataset.k, +c.dataset.v);
    });
    $('calRows').addEventListener('pointerdown', (e) => { const c = e.target.closest ? e.target.closest('.chip') : null; if (!c) return; e.preventDefault(); if (c.dataset.act) this.calAct(c.dataset.act); else if (c.dataset.k) this.setOpt(c.dataset.k, +c.dataset.v); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && Rejeux.now) { Replay.P.playing = false; return; } if (document.hidden && !this.overlayOpen() && this.race.state !== 'menu') this.setPause(true); });
    /* autre fenêtre devant le jeu (Alt+Tab, deuxième écran) : les touches sont lâchées et la voiture partait seule dans le mur ; pause.
       En ligne, la course continue de toute façon : on ne prend pas le volant au joueur pour un clic à côté */
    window.addEventListener('blur', () => setTimeout(() => { const s = this.race.state; if (!document.hasFocus() && !this.paused && !this.netRun && !this.overlayOpen() && !Photo.on && !Replay.on.v && (s === 'grid' || s === 'countdown' || s === 'green' || s === 'qualy')) this.setPause(true); }, 120));
    /* Ctrl rétrograde et W accélère : Ctrl+W ferme l'onglet, et le navigateur ne laisse pas l'empêcher ; il demande au moins confirmation */
    window.addEventListener('beforeunload', (e) => { if (Input.ctrl && this.race.state === 'green' && !this.paused && !this.overlayOpen()) { e.preventDefault(); e.returnValue = ''; } });
    /* téléphone en vertical pendant la course : pause + message « tourne ton téléphone » (portraitSync, aussi appelé
       par phoneHudTick : démarrer une course déjà en vertical mettait le voile sans pause, la course courait dessous).
       Retour à l'horizontale : reprise automatique seulement si la pause vient du portrait (une pause manuelle reste).
       En ligne, la course ne se met pas en pause : le message le dit (l'IA conduit) au lieu d'annoncer une pause fausse. */
    this.portraitSync = () => {
      const portrait = Input.state.touch && innerHeight > innerWidth;
      if (portrait && !Rejeux.now && this.race.state !== 'menu' && this.race.state !== 'finished' && !document.body.classList.contains('inmenu') && !this.overlayOpen()) {
        const sp = document.querySelector('#rotHint span');
        if (sp) sp.textContent = this.netRun ? T('La course se joue à l\'horizontale. En ligne, elle continue : l\'IA conduit ta voiture en attendant.') : T('La course se joue à l\'horizontale. Elle est en pause.');
        if (!this.paused) { this._portraitPaused = true; this.setPause(true); }
      } else if (!portrait && this._portraitPaused) { this._portraitPaused = false; if (this.paused && this.race.state !== 'menu') this.setPause(false); }
    };
    window.addEventListener('resize', () => { this.resize(); this.portraitSync(); });
    window.addEventListener('orientationchange', () => setTimeout(() => { this.resize(); this.portraitSync(); }, 200));
    if (/[?&]debug=1/.test(location.search)) document.body.classList.add('debug');
    if (/[?&]fixedres=1/.test(location.search)) this.perf.adaptive = false;
    { const tm = /[?&]track=(\w+)/.exec(location.search); if (tm && TRACKS[tm[1]]) this.trackOverride = tm[1]; }      // ?track=short|inter|super|roval : circuit de la course rapide (tests)
    this.resize();
    const m = /[?&]seed=(\d+)/.exec(location.search);
    if (this.fond) { this.prepare(m ? +m[1] : undefined); this.showTitle(); } else this.startRace(m ? +m[1] : undefined);      // écran-titre puis garage au lancement (?menu=0 : départ direct)
    this.bindMeta();
    if (!Save.ok) { this.toast('Sauvegarde indisponible : la progression ne sera pas conservée', 4000);
      /* bandeau persistant (D30) : le toast seul disparaît, le joueur doit le savoir toute la session */
      const b = document.createElement('div'); b.id = 'saveBar'; b.setAttribute('role', 'button'); b.tabIndex = 0;
      b.textContent = T('Sauvegarde indisponible dans ce navigateur · toucher pour exporter ta partie');
      const open = () => { this.showSettings(); }; b.onclick = open; b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') open(); };
      document.body.appendChild(b); }
    else if (Save.note) this.toast(T({ brokenBak: 'Sauvegarde abîmée : la copie de secours du dernier lancement a été rechargée', broken: 'Sauvegarde abîmée et illisible : le jeu repart de zéro (l\'ancienne est gardée à part)', oldBak: 'Sauvegarde d\'une ancienne version : la copie de secours a été rechargée', old: 'Sauvegarde d\'une ancienne version : elle ne peut pas être reprise (elle est gardée à part)', mig: 'Nouveautés activées pour toi : tour de formation et arrêt obligatoire (Réglages, Course, pour les couper)' }[Save.note]), 6000);
    return true;
  },

  addCar(car) { car.idx = this.cars.length; this.cars.push(car); this.scene.add(car.group); },
  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  },

  /* prépare la course montrée par un menu (accueil, quartier général) : grille, météo, grille de départ, mais ni décor ni carrosseries. Au menu on
     voit le garage, jamais la piste : les construire là prenait les deux tiers du démarrage du jeu. Tout est construit au lancement (beginRace),
     derrière l'écran de chargement */
  prepare(seed) { this._fond = true; try { this.startRace(seed); } finally { this._fond = false; } this.race.state = 'menu'; },
  /* la carrosserie d'un adversaire ; derrière un menu, on note seulement qu'elle reste à faire */
  habille(c, kind) {
    if (!this.fond) { rebuildCar(c, kind); return; }
    c.vide = true; c.attend = null; c.kind = kind; c.mdl = Modeles.forCar(kind, c, this); c.lod = CarLOD.of(c); setVehDim(c, kind);
  },
  /* la piste va se voir alors que la course n'était que préparée (course simulée, rediffusion) : on finit le travail */
  complete() {
    if (!this.fond) return; this.fond = false;
    this.applyPaint(); Look.apply(this, this.lookLevel()); this.setTrack(Track.id);
  },
  /* (re)lance une course : grille à 2 de front, joueur en milieu de grille, adversaires tirés au sort */
  startRace(seed) {
    this.fond = !!this._fond;          // fond : course préparée derrière un menu (prepare)
    /* refonte R14 : les 10 dernières surcouches de startRace sont absorbées, dans leur ordre d'exécution. Avant la course : pénalités
       en secondes remises à zéro (15zw-monoplaces.js), état des voitures d'une course à l'autre (15zr-physique2.js), tunnels (15r-tracks3.js) */
    Fun.arm(this); Rules.penReset(this); this.carReset(); this.tunReset(); Trains.reset(this); Avant.reset(this); RedFlag.plan(this);
    FarBody.reset(this);          // voitures lointaines (15zzp-ombres.js)
    this.loaderStart();          // R8 : écran de chargement (ancienne surcouche de 15zk-finitions.js)
    this.extrasStart();          // R9 : traces effacées, podium refermé (15zf-extras.js, ancienne surcouche)
    this._driftDone = false;          // R7 : anciennes surcouches de 15zd-modes.js (score de drift) et 15x-editor.js (circuit dessiné en course rapide)
    if (this.mode === 'quick' && !this.trackOverride) { const t = Save.quick.last.track; if (TRACKS[t] && TRACKS[t].user) this.trackOverride = t; }
    Eng.raceStart(this);          // R3 : ancienne surcouche de 15zs-ingenieur.js (réglage mémorisé en carrière, clé de course)
    if (this.careerSide && this.careerSide.disc && this.special) this.raceDiscId = this.careerSide.disc;          // R5 : ancienne surcouche de 15k-careerlife.js (épreuves annexes et coupe : discipline de la catégorie de la carrière)
    Incidents.clear(this); Cones.restore(); this.catLivery();          // R4 : anciennes surcouches de 15z-incidents.js (cônes relevés) et 15q-custom.js (livrée de la catégorie)
    seed = seed == null ? (Math.random() * 2147483647) | 0 : seed;
    this.seed = seed; this.rng = mulberry32(seed); this.simRng = mulberry32(((seed ^ 0x5bd1e995) >>> 0) || 1);
    { const off = this.time; this.time = 0; this.time0 = 0; if (this._raisedAt != null) this._raisedAt -= off; this._blueShown = 0; this._rkT = -9; this._aidT = 0; this._fsT = 0; this._acT = 0; }          // l'horloge de jeu repart de 0 à chaque course : avec la même graine, les mêmes calculs donnent les mêmes arrondis (plan 2027, lot 2)
    const R = this.race; R.state = 'grid'; R.t = 0; R.goTime = CFG.race.goTime; /* avant : gardé de la course d'avant ; en ligne, chacun partait à une heure différente */ R.finishCount = 0; R.cut = false; R.endT = -1; R.waitT = 0; R.greenTime = 0; R.wxT0 = null; R.rolling = false; R.gridSet = false; R.flag = 'green'; R.flagT = R.clearT = R.noTrigT = 0;
    R.sb = [null, null, null]; R.fl = null; this._pracDone = false;          // audit 8 (lot D) : meilleur temps de la course par secteur et meilleur tour, avec leur auteur ({ t, c })
    Caution.cap = 0; this.flagBanner = null; FX.clear(); Parts.clear(); this._cdN = -1; if (Replay.on.v) this.closeReplay(true); if (Photo.on) this.closePhoto(true);
    this.stats = { mistakes: 0, impacts: 0, heavy: 0, cautions: 0, tows: 0, outs: 0, pits: 0 }; this.pitReq = false; this.orderLoss = 0; PitCrew.clear();
    $('results').classList.remove('on');
    this.applyOptions(); const career = this.mode === 'career'; this.gridMode = this.mode; Replay.reset(this.cars); Moments.reset(this); Chatter.reset();
    const sp = this.special;
    if (sp && (sp.id === 'endu' || (MODE2[sp.id] && MODE2[sp.id].sim))) setPhysMode(1); else if (sp && sp.id !== 'duo') setPhysMode(0);
    Epoques.sync(this);          // l'époque de la grille, avant toute mesure de la voiture (05y-epoques.js)
    const D = this.curDisc = Fun.disc(Epoques.disc(career ? catDisc(this.career) : sp && !this.raceDiscId ? DISC.stock : DISC[this.raceDiscId] || DISCIPLINES[this.profile.opt.disc] || DISC.stock));      // carrière : la discipline de sa catégorie
    let tid = career ? this.venue.track : (this.qm && this.qm.trk) || (this.trackOverride || TRACK_ORDER[this.profile.opt.track]);
    if (!career && !(this.qm && this.qm.id === 'inv') && !trackOk(D, tid)) { tid = D.tracks[0]; this.toast(T('{d} : circuit remplacé par {t}', { d: T(D.name), t: T(TRACKS[tid].name) }), 2600); }
    if (!career && !sp && !this.netRun && !this.champRun && (!this.qm || this.qm.id === 'elim' || this.qm.id === 'fun' || this.qm.id === 'party' || (this.qm.id === 'soir' && !this.qm.car)) && !TRACKS[tid].lieuId && (Save.quick.last.ver || Save.quick.last.trace || Save.quick.last.surf)) tid = Versions.key(Object.assign({}, Save.quick.last, { track: tid }));          // à l'envers, en miroir (05se-versions.js)
    PitLayout.want = { disc: D.real || D.id, n: Rules.fieldSize(this, tid) };                              // stands adaptés à la catégorie et au plateau (03b-pits.js)
    this.setTrack(tid);
    const tdef = Track.def;
    const sky = this.raceSky();
    Weather.sun = { night: 0, grey: 3, day: 8, hot: 12, dusk: 5, dawn: 2, golden: 7 }[sky] || 8;
    { const w = career || sp ? 1 : this.profile.opt.weather | 0, h = hash2(seed % 9973, 71); Weather.verre = !tdef.salle || !tdef.salle.verre ? 0 : w === 2 ? 0.6 + 0.4 * h : w && h < 0.45 ? 0.35 + h : 0; if (tdef.salle && tdef.salle.verre) this.applyScene(Salles.sky(sky)); }          // la Grande Serre : la pluie choisie tombe sur le toit, sous un ciel gris
    RedFlag.averse = dryOnly(D.id, tid) && tdef.surface !== 'ice' && !sp && !this.netRun && !tdef.salle ? (career ? (this.venue.weather || {}).holdP || (this.venue.weather || {}).rainP || 0 : this.profile.opt.weather === 1 ? 0.3 : 0) : 0;          // série qui ne court pas mouillé : l'averse interrompt la course (RedFlag.plan)
    this.sponsors = career ? pickSponsors(this.profile.raceNo, mulberry32(seed ^ 0x9e3779b9), { lap: lapRef(tdef, D), speed: speedRef(tdef, D), disc: D && D.id, field: D && D.field, twoComp: !!(D && D.twoComp), mstop: !!(career && D && !D.twoComp && this.venue && this.venue.laps >= 6 && this.venue.laps * lapRef(tdef, D) >= 540) }) : []; /* les primes passent à l'échelle de la catégorie plus bas, avec Diff.pay (lot G : elles l'étaient deux fois) */ this.passes = 0; this.passCool = {}; this.ahead = null; this.report = null; this._resGel = false; this.raceSpent = 0; if (career && this.career) this.career.inRace = { round: this.career.round | 0, spent: 0 };      // course rapide : à armes égales, sans argent ni contrats
    this.wkRun = career && !sp ? Weekend.runSes(this.career) : null;          // R4 : la course du week-end qui se prépare (sprint, course, duels)
    this._hr = null; this._hPact = null;          // R6 : radio et pacte du récit, posés par recitRace
    R.laps = sp && sp.id === 'duo' ? Rules.laps(this, false) : sp ? (sp.id === 'ta' ? (sp.essai ? 3 : (Save.quick.last.ttLaps || 5)) : sp.id === 'start' ? 1 : Math.max(3, Math.round(10 * TRACKS.inter.lapEst / lapRef(tdef, D) * (sp.id === 'endu' ? 3 : 1)))) : Rules.laps(this, career);      // même durée de course quel que soit le circuit                                // réglages du joueur (nombre de tours : pris en compte à chaque nouvelle course)
    Weather.make(dryOnly(D.id, tid) ? Object.assign({}, career ? this.venue.weather : null, { rainP: 0 }, tdef.salle ? { windMax: 0, temp: 14 } : null) : career ? this.venue.weather : null, (tdef.salle && dryOnly(D.id, tid)) || tdef.surface === 'ice' ? 0 : career ? 1 : this.dailyWeather != null ? this.dailyWeather : sp && MODE2[sp.id] && MODE2[sp.id].rain ? 2 : sp ? (sp.id === 'endu' ? 1 : 0) : this.profile.opt.weather, mulberry32(seed ^ 0x51ed270b), sky, R.laps * lapRace(tdef, D));
    this.rnd = career ? this.career.round : 0; AIProg.seed = career ? this.career.seed : (sp || (this.qm && (this.qm.id === 'duel' || this.qm.id === 'inv')) ? 1234 : 0); AIProg.drivers = career ? this.career.drivers : null; AIProg.tr = career ? this.career.tr : null; AIProg.equal = !career;
    const tmOn = !sp || sp.id === 'cup' || sp.id === 'daily', tmC = career ? this.career : !sp ? this.quickTeam() : -1;          // audit 8 (lot A3) : écurie de chaque voiture (c.tm, −1 sans écurie : modes spéciaux, toi en course rapide si tu cours pour ton compte ; lot G : ou l'écurie choisie)
    /* toutes les voitures, même celles qui ne courent pas cette fois : sinon le vainqueur de la course d'avant, absent de celle-ci, gardait sa
       première place, et le résumé annonçait sa victoire (petit plateau après un grand, contre-la-montre) */
    for (const c of this.cars) { c.finished = false; c.finishPos = 0; c.finishTime = c.finishDist = c.lastLap = c.bestLap = NaN; c.grid = 0; c.dnq = false; }          // dnq : posé au règlement d'une finale de repêchage, il ne doit pas suivre la voiture à la manche suivante
    for (const c of this.cars) { c.tm = tmOn ? Meta.teamOf(c.id, tmC) : -1; if (c.id > 0) { const D = career ? this.career.drivers[c.id] : null, L = LIVERIES[(c.id - 1) % LIVERIES.length]; c.name = D ? D.name : L[3]; if (!career && tmC >= 0 && Save.quick.last.seat === 1 && (c.id === 2 * tmC + 1 || c.id === 2 * tmC + 2)) c.name = LIVERIES[c.id === 2 * tmC + 1 ? c.id : c.id - 2][3]; /* lot G : tu prends la voiture du n° 1, le n° 2 est ton coéquipier et le n° 1 part ailleurs */ c.tag = c.name.split(' ').pop().slice(0, 3).toUpperCase(); } }      // en carrière, les pilotes ont leur propre nom (jeunes talents compris)
    { const pr = career ? Career.aiAge(this.career) : 0, rk = career ? Math.max(0, 1 - pr / 8) : 0; AIProg.v = 0.22 * pr - 1.0 * rk; AIProg.g = 0.07 * pr; AIProg.a = 0.145 * pr - 0.2 * rk; AIProg.b = 0.05 * pr; }       // les adversaires progressent avec les courses
    /* début de carrière : la voiture du joueur (sans amélioration) était la plus lente du plateau en ligne droite (vitesse et reprises
       sous le moins bon adversaire, −2 % sous la moyenne) : tout le monde le doublait dans les lignes droites. Les adversaires partent
       maintenant au niveau du joueur en moyenne, et l'écart se referme sur les premières manches (rk) ; ensuite, rien ne change */
    Rules.setupField(this); const act = this.cars.filter((c) => !c.absent);                        // plateau selon le circuit (16 à 30 voitures)
    let gridCars;
    if (sp && sp.id === 'rev') {                                                                                // grille inversée : les plus rapides partent derrière, le joueur au fond
      const ais = act.filter((c) => c !== this.player).sort((a, b) => Career.skillOf(1234, a.id) - Career.skillOf(1234, b.id));
      gridCars = ais.concat(this.player);          // vraiment au fond (avant : avant-dernier)
    } else if (career) { const ids0 = this.wkBase = Career.grid(this.career, this.rng), ids = Weekend.on(this.career) ? Weekend.gridIds(this.career, ids0) : ids0; gridCars = ids.map((id) => this.cars[id]).filter((c) => c && !c.absent); for (const c of act) if (!gridCars.includes(c)) gridCars.push(c); }          // carrière : départ selon le classement ; R4 : ou la grille du week-end (qualifications, manches, pénalités)                      // carrière : départ selon le classement du championnat
    else {
      const ais = act.filter((c) => c !== this.player);
      for (let i = ais.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); const t = ais[i]; ais[i] = ais[j]; ais[j] = t; }
      if (this.qm && this.qm.id === 'inv') { const sk = new Map(ais.map((c) => [c, Career.skillOf(1234, c.id) + 0.3 * this.rand()])); ais.sort((a, b) => sk.get(a) - sk.get(b)); }          // épreuve sur invitation : la grille suit le talent, et chaque pilote garde le sien d'une manche à l'autre
      const qs = Save.quick.last.start, slot = !sp ? (qs > 0 ? Math.min(qs - 1, act.length - 1) : act.length - 1) : Math.min(Math.round(CFG.race.playerSlot * act.length / 22), act.length - 1);
      gridCars = []; for (let k = 0; k < act.length; k++) gridCars.push(k === slot ? this.player : ais.pop());
    }
    if (this.qm && this.qm.grid) gridCars.sort((a, b) => { const g = this.qm.grid, i = g.indexOf(a.id), j = g.indexOf(b.id); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });          // soirée en salle : grille de la manche d'avant (15zzzk-soiree.js)
    Assist.reset();
    if (career) for (const o of this.sponsors) o.reward = Math.round(o.reward * Diff.pay * Argent.durK(this.career) * (Argent.pilot(this.career) ? 0.6 : 1) / 10) * 10;      // carrière : les primes de sponsors suivent les gains de la division
    for (let k = 0; k < gridCars.length; k++) {
      const car = gridCars[k];
      const q = Starts.slot(this, k), { s, lat } = q;
      car.comp = Tyres.fold(car === this.player ? this.departComp(this.playerSetup().comp) : this.aiComp()); car.tt = COMP[car.comp].topt - 22 + 6 * this.rand(); car.tire = 0; car.tireF = car.tireR = car.ttF = car.ttR = null;          // par essieu aussi : sinon un reste de la course d'avant changeait la suivante
     
      car.fuel = car === this.player ? FUEL.tank * this.playerSetup().fuel / 10 : FUEL.tank * (0.9 + 0.1 * this.rand()); if (this.curDisc && this.curDisc.energy) car.fuel = FUEL.tank / 2;          // électrique : poids constant, sans essence
      car.fuelPerLap = 0; car.fuelAtLap = car.fuel;
      car.resetDamage(); car.pit = null; car.hold = false; car.lockT = 0; car.pitStops = 0; car.lastPitLap = -99; car.lastTyreLap = -99; car.retired = false; Starts.put(this, car, k);          // refonte R13 : frein de parking (hold) remis à zéro : une voiture encore arrêtée aux stands à la fin d'une course partait freinée à la suivante (même graine, course différente)
      car.lapIdx = -1; car.lapStart = 0; car.lastLap = car.bestLap = NaN; car.lapNo = 1;
      car.secIdx = Math.floor(s * 3 / Track.total); car.secOk = false; car.secStart = 0; car.secLast = [NaN, NaN, NaN]; car.secBest = [NaN, NaN, NaN]; car.secCls = ['', '', '']; car.secLap = [-1, -1, -1]; car.grid = 0;          // R1 : temps des 3 secteurs, place de départ
      car.finished = false; car.finishPos = 0; car.finishTime = NaN; car.finishDist = NaN; car.draft = 0;
      if (car === this.player) { car.ai = null; car.ctrl = this.playerCtrl; }
      else { AI.make(car, this.rng, lat, true); Starts.settle(car, q); const r = this.rand(), trK = career && this.career.tr && car.tm >= 0 ? this.career.tr[car.tm] : 0.5, ptsK = career && this.career.table && this.career.table[car.id] ? clamp(this.career.table[car.id].p / 200, 0, 1) : 0.5, bold = clamp(0.65 - trK * 0.5 + ptsK * 0.2, 0.1, 0.8); car.ai.strat = r < 0.2 * bold + 0.05 ? 'early' : r < 0.35 ? 'late' : r < 0.35 + 0.2 * bold ? 'two' : r < 0.75 - 0.2 * trK ? 'save' : 'std';          /* stratégie pondérée par écurie et classement (C39) */ }   // stratégie de stands
    }
    if (!career && !sp && !(this.qm && this.qm.id === 'inv') && !(this.qm && this.qm.grid)) {          // course rapide : la grille suit le niveau des pilotes, comme après des qualifications (audit 6 : grille au hasard, le talent ne comptait presque pas) ; R13 : aléa 0,45 au lieu de 0,3 (grille corrélée à 0,94 au talent : une course propre de 3 tours finissait presque dans l'ordre du talent)
      const ais = gridCars.filter((c) => c !== this.player && c.ai), sk = ais.map((c) => [c.ai.skill + 0.45 * this.rand(), c.ai.skill]).sort((a, b) => b[0] - a[0]);
      ais.forEach((c, i) => { c.ai.skill = sk[i][1]; });
    }
    AI.front(gridCars);
    Rules.setupStages(this); HudX.reset();
    const rk = career ? (k) => Save.ceff(this.career, k) : !sp ? Save.qeff : null;         // règles : celles de la carrière ou de la course rapide
    this.noCautions = Fun.active() || (!!rk && !rk('yellow')); this.noSC = D.sc === false;          // noSC : pas de voiture de sécurité avant qu'elle existe, mais des drapeaux jaunes et le drapeau rouge
     this.noPen = !!rk && !rk('pen'); Mech.failOn = !rk || !!rk('fail');
    /* audit 8 (lot A2) : chaque écurie a sa voiture (deux qualités, un défaut, 13j-concepts.js) ; en course rapide, option « voitures
       identiques » ; les modes spéciaux (défis, contre-la-montre, à deux…) gardent des voitures identiques */
    const cptSeed = career ? this.career.seed : 0, cptOn = career || (!sp && !Save.quick.last.same), cptOf = (c) => (cptOn ? Concept.forTeam(c.tm, cptSeed) : -1);
    this.cptSeed = cptOn ? cptSeed : null;
    const genSp = typeof Inter !== 'undefined' ? Inter.raceSpec(this) : null;          // audit 8 (lot J) : génération de voitures de la catégorie (carrière, ou choisie en course rapide)
    for (const c of this.cars) {
      if (c.absent) continue; const Dc = Fun.mixDisc(this, c, D); if (c === this.player) { if ((c.kind || 'stock') !== D.body) { c.kind = D.body; c._paintSig = null; } this.applyPaint(); continue; }
      const L = LIVERIES[(c.id - 1) % LIVERIES.length], lv = Meta.livery(c.tm), col = lv ? lv[0] : L[0], acc = lv ? lv[1] : L[1]; let recol = col !== c.color || acc !== c.accent;          // audit 8 (lot A3) : les deux voitures d'une écurie ont la même livrée (numéro et casque différents)
      { const n = this.carNum(c); if (n !== c.num) { c.num = n; recol = true; } } const lk = lv ? Marques.team(c.tm, D.id, 1)[0] : null; if (lk !== (c.logoK == null ? null : c.logoK)) recol = true;
      c.color = col; c.accent = acc; c.logoK = lk; { const fk = KartFun.look(c); if (fk !== (c.fk || '')) { c.fk = fk; recol = true; } }          // Kart fun : chacun son kart et sa tenue
      if (recol || (c.kind || 'stock') !== Dc.body || c.mdl !== Modeles.forCar(Dc.body, c, this) || c.lod !== CarLOD.of(c) || c.vide) this.habille(c, Dc.body);
      c.mass = CFG.car.mass; applyDiscipline(c, Dc); c.P.fragile = c.P.fuelK = 1; Concept.apply(c, cptOf(c), D.id); Fiche.apply(c, this, Dc.id); if (typeof Inter !== 'undefined') Inter.apply(c, genSp);
    }      // silhouette et caractéristiques de la discipline (masse remise à la base avant : sinon elle baissait d'une course à l'autre)
    if (sp) Modes.setup(this, sp);
    if (sp && sp.id === 'duo') Duo.attach(this);
    Humeur.start(this);          // lot 4 de la refonte : les pilotes accrochés aux courses d'avant s'en souviennent (10-ai.js)
    if (career && this.career.heat >= 3) { const rv = this.cars[this.career.rival]; if (rv && rv.ai && !rv.absent) { rv.ai.foe = this.player.id; rv.ai.revenge = 1e6; rv.ai.hotRv = true; } }       // rivalité chaude : le rival te colle et te ferme la porte
    this.player.ownP = null; if (career && Patron.on(this.career)) { const m = this.cars[Meta.mateOf(this.career)]; if (m && m.ai && !m.absent) m.ownP = Object.assign({ of: this.bossKey() }, m.P); }          // audit 8 (lot G) : la deuxième voiture du pilote-patron, telle qu'elle sort de l'usine (bossCars)
    this.player.lest = 0; this.applyUpgrades(this.player);
    if (sp && sp.essai) Motoriste.tryOn(this.player, 'kart', sp.essai.eng, sp.essai.ch, D.id);          // création de l'écurie : le kart tel qu'on va le signer
    this.player.topSpeed = 0; this.maxWet = 0; this.startRank = this.player.rank;
    if (sp && sp.id === 'ta') { for (const c of this.cars) if (c !== this.player) { c.gone = true; c.out = true; c.absent = true; c.group.visible = false; } this.fieldN = 1; this.updateRanking(); }       // contre-la-montre : seul sur la piste (les autres ne comptent pas)       // contre-la-montre : seul sur la piste
    PitLayout.assign(this); PitPaint.paint(this);                                                            // boîtes : une par voiture (le joueur au milieu), ou zone commune si la place manque ; couleurs des vraies voitures
    this.stratPlan = null;          // R3 : le plan A/B/C choisi au MFD ne vaut que pour cette course
    this.plan = { comp: Weather.plan.rainAt >= 0 && Weather.plan.rainAt < 8 ? Tyres.fold(3) : 1, fuel: 0, df: 0, press: 0 };            // plan du prochain arrêt aux stands (réglable dans le menu rapide)
    this.updateRanking();
    ChaseCam.snap();
    this.hudT = this.towerT = 9;
    /* R7 et R8 : anciennes surcouches, dans leur ordre : 15i-quick.js (rattrapage), 15n-race.js (type de départ, multi-classes, DRS),
       15o-rules2.js (lest, grille inversée, drapeau rouge), 15u-ui3.js (télémétrie, vibrations), 15za-joueur.js (barre d'aide),
       15zd-modes.js (derby, drift), 15zg-phone.js (DRS sur le côté), 15zk-finitions.js (faux départ, chargement) */
    CatchUp.reset(this); this.raceStartSetup(); this.rulesStart(); Telem.reset(this); Telem.hide(); Rumble.reset(); if (!(((this.root.meta || {}).cnt || {}).races >= 3)) this.showHelp(15); this.modesStart(); this.qmStart(); this.phoneStart();
    this.finStart();
    Tele.skip(); Tele.reset();          // R8 : nouvelle course : plus d'avant-course ni de bandeau en cours
    /* refonte R14 : suite des anciennes surcouches, dans leur ordre : ambiance (15l-ambiance.js), relais (15zz-endurance.js), règles des catégories (15p-cats2.js),
       éclats et rayures (15s-pitlife.js), sauts (15t-tracks4.js), stratégie (15zj-strategie.js), état de la piste (15zn-matieres.js),
       position de départ pour la physique et débris (15zr-physique2.js), soirée de terre (15zx-terre.js) */
    this.ambStart(); Vif.start(this); this.enduStart();          // les relais après l'ambiance : elle remettait le ciel à zéro, et le jour ne passait jamais en endurance
    this.catsStart(); Proches.arme(this); Grille.arme(); this.pitlifeStart(); this.airStart(); this.stratStart(); this.trackStateStart(); this.physStart(); this.dirtStart();
    Flashback.reset();          // flashback : rien à rembobiner au départ, compteur remis à zéro (15zzl-flashback.js)
  },
  /* ambiance de la course : manche de carrière, heure choisie en course rapide, défi du jour */
  raceSky() {
    if (this.mode === 'career' && this.venue) return this.venue.sky;
    const sp = this.special; if (sp && sp.daily && sp.daily.sky) return sp.daily.sky; if (sp && sp.sky) return sp.sky;
    return !sp && this.mode === 'quick' ? Save.quick.last.sky : 'day';
  },
  playerSetup() { return this.mode === 'career' ? this.profile.setup : SETUP_BASE; },          // hors carrière : réglages de base
  /* change de circuit : géométrie, stands, décor 3D, mini-carte, limites de couloir de l'IA */
  /* niveau de détail du décor : 0 léger · 1 moyen · 2 complet (Auto : moyen sur écran tactile) */
  /* rendu : 0 aucun effet · 1 grain des surfaces · 2 grain + ombres + reflets (Auto : 2 sur ordinateur, 1 sur écran tactile) */
  lookLevel() { return Gfx.conf(this.profile && this.profile.opt).look; },          // niveaux Bas → Hyper Max (04e-gfx.js)
  sceneryLevel() { return Gfx.conf(this.profile && this.profile.opt).scen; },          // -1 : Ultra bas
  /* distance d'affichage : plan lointain de la caméra, brouillard et ciel ramenés en dessous */
  applyDraw() { const D = [900, 1800, 4500][this.profile.opt.draw == null ? 2 : this.profile.opt.draw]; this.drawFar = D; if (this.camera.far !== D) { this.camera.far = D; this.camera.updateProjectionMatrix(); } if (this.sky) this.sky.scale.setScalar(Math.min(1, D * 0.9 / 2600)); },
  /* images/s maximales (0 = celles de l'écran) ; économie de batterie : 30 en course, 15 dans les menus */
  frameCap() { const o = Save.opt; if (o.battery) return this.race && (this.race.state === 'menu' || this.overlayOpen()) ? 15 : 30; return [30, 60, 0][o.fpsCap == null ? 2 : o.fpsCap]; },
  /* détail des voitures : reconstruit les carrosseries quand il change */
  applyLod() {
    const l = Gfx.conf(this.profile && this.profile.opt).lod; if (l === CarLOD.lv) return; CarLOD.lv = l;
    if (!this.cars) return; for (const c of this.cars) { if (c === this.player) continue; this.habille(c, c.kind || 'stock'); }
    if (this.player && this.root) { this.player._paintSig = null; this.applyPaint(); }
  },
  setTrack(id) {
    const W = PitLayout.want, fun = Fun.active(), pk = W.disc + '|' + id + '|' + W.n + (fun ? '|fun' : '');
    if (!TRACKS[id] || (this.trackId === id && this.worldLevel === this.sceneryLevel() && this.pitKey === pk)) return false;        // le décor est reconstruit si le circuit, le niveau de détail ou les stands (catégorie, plateau) changent
    if (this.trackId !== id) { Track.configure(TRACKS[id]); AI.sync(); this.trackId = id; } else PitLayout.apply(W.disc, W.n);
    this.pitKey = pk; KartFun.on = fun; Vif.stop();
    if (this._fond) { this.worldLevel = null; Barriers.build(PitLayout.want.disc); Cones.reset(); MiniMap.init(); this.applyScene(Salles.sky(this.raceSky())); return true; }          // derrière un menu : le décor sera construit au lancement ; les murs tout de suite, un tour simulé (qualifications de la carrière) roule contre eux
    this.fond = false;
    this.scene.remove(this.envGroup);
    this.envGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) { if (m.map) m.map.dispose(); m.dispose(); } });
    this.envGroup = new THREE.Group(); this.scene.add(this.envGroup); if (!PaceCar.car) PaceCar.init(this.scene); buildWorld(this.envGroup); KartFun.decor(this.envGroup); Fun.decor(this.envGroup); Night.apply(Night.on); Look.reapply(this);
    MiniMap.init(); ChaseCam.snap(); this.applyScene(Salles.sky(this.raceSky()));          // une salle a son éclairage (05sb-salles.js)
    return true;
  },
  refaitDecor() { this.worldLevel = null; this.setTrack(Track.id); PitPaint.paint(this); Vif.start(this); },
  replacePlayer() {          // touche R : remet la voiture sur la piste (voie centrale), à l'arrêt
    const c = this.player; c.place(c.pj.s, clamp(c.pj.lat, -6, 6)); c.draft = 0; ChaseCam.snap();
  },
  setPause(p) { this.paused = p; $('pause').classList.toggle('on', p); if (p) { $('standings').classList.remove('on'); MFD.close(this); } { const q = $('qualy'); if (q) q.style.visibility = p ? 'hidden' : ''; } if (p) PauseMenu.open(); Sound.hold(p); },      // le bandeau des qualifications passait sur le menu pause (audit 6)
  /* p : valeurs des {paramètres} du texte. La clé est traduite ici, une seule fois */
  toast(msg, ms, p) {
    const t = $('toast'); t.textContent = T(msg, p); t.classList.add('on');
    clearTimeout(this._tt); let n = 0;
    /* pas de place à l'écran (15zzzk-place.js) : le message attend son tour, six secondes au plus, au lieu de passer sans être vu */
    const fin = () => { if (t._pc && n < 12) { n++; this._tt = setTimeout(fin, 500); } else if (n && n < 20) { n = 20; this._tt = setTimeout(fin, 1300); } else t.classList.remove('on'); };
    this._tt = setTimeout(fin, ms || 1400);
  },

  /* message de détail (les autres pilotes, ce qui se lit déjà ailleurs à l'écran) : seulement avec « Messages en course : Tous » */
  detail(msg, ms) { if (this.profile.opt.msgs) this.toast(msg, ms); },

  /* classement : les arrivés par ordre d'arrivée, puis les autres par distance parcourue */
  updateRanking() {
    const o = this.order, R = this.race; o.length = 0;
    for (const c of this.cars) if (!c.absent) o.push(c);
    /* avant le départ, le classement est la grille ; pendant le lancement, (on n'a pas le droit de doubler), sous drapeau jaune et juste après le vert,
       deux voitures côte à côte gardent leur ordre : il faut être nettement devant (H mètres) pour prendre la place. Avant, à égalité le joueur gagnait toujours une place */
    const H = R.state === 'grid' ? Infinity : R.state !== 'green' ? 0 : R.rolling || R.formation ? 60 : R.flag === 'yellow' ? 2.5 : this.time - (R.greenTime || 0) < 8 ? 1.5 : 0;
    if (H) {
      const w = (c) => (c.elim ? 3 : c.finished ? 0 : c.gone ? 2 : 1), key = R.state === 'grid' ? 'gpos' : 'rank';
      o.sort((a, b) => w(a) - w(b) || (a.elim ? b.elim - a.elim : a.finished ? a.finishPos - b.finishPos : (a[key] || 99) - (b[key] || 99)));
      for (let i = 1; i < o.length; i++) for (let j = i; j > 0 && w(o[j]) === 1 && w(o[j - 1]) === 1 && o[j].dist - o[j - 1].dist > H; j--) { const t = o[j]; o[j] = o[j - 1]; o[j - 1] = t; }
      for (let i = 0; i < o.length; i++) o[i].rank = i + 1;
      return;
    }
    o.sort((a, b) => (a.elim || b.elim ? (!a.elim ? -1 : !b.elim ? 1 : b.elim - a.elim) : a.finished !== b.finished ? (a.finished ? -1 : 1) : a.finished ? a.finishPos - b.finishPos : a.gone !== b.gone ? (a.gone ? 1 : -1) : b.dist - a.dist));
    for (let i = 0; i < o.length; i++) o[i].rank = i + 1;
  },

  /* aspiration : derrière une voiture, à moins de ~24 m et dans son axe */
  /* aspiration : derrière une voiture, à moins de ~30 m (36 m en superspeedway) et dans son axe ; les trains de voitures vont plus vite ;
     une voiture collée au pare-chocs de celle de devant la pousse (poussette) : le duo gagne de la vitesse */
  updateDraft(dt) {
    const k = 1 - Math.exp(-dt * 2.5), rng = PH.draftRange * (Track.lieuId === 'super' ? 1.2 : 1), span = rng - 4.5;
    for (const c of this.cars) {
      c._d = 0; c._ahead = null; c.push = 0; c.tail = 0;
      if (c.gone || c.vf <= 25 || c.flip) continue;
      for (const o of this.cars) {
        if (o === c || o.gone || o.flip) continue;
        const ds = Track.wrapDelta(o.pj.s, c.pj.s);
        if (ds > 4.5 && ds < rng) { const dl = Math.abs(o.pj.lat - c.pj.lat); if (dl < 2.8) { const d = (1 - (ds - 4.5) / span) * (1 - dl / 2.8); if (d > c._d) { c._d = d; c._ahead = o; } } }
      }
    }
    for (const c of this.cars) {
      if (c.gone) continue;
      const a = c._ahead; let d = c._d;
      if (a) {
        d *= 1 + PH.draftTrain * Math.min(1, a._d * 1.5);                                       // celui de devant aspire lui-même quelqu'un : le train file
        const ds = Track.wrapDelta(a.pj.s, c.pj.s), dl = Math.abs(a.pj.lat - c.pj.lat);
        if (ds < 12 && dl < 1.6) a.tail = Math.max(a.tail, 1 - (ds - 4.5) / 7.5);                  // une voiture collée derrière « remplit » le sillage : celle de devant traîne moins
        if (ds < 6.3 && dl < 1.2 && Math.abs(a.vf - c.vf) < 4 && c.thr > 0.5) { a.push = 1; d = Math.max(d, 1); }   // pare-chocs contre pare-chocs
      }
      c.draft += (Math.min(1.25, d) - c.draft) * k;
    }
  },

  /* une image de simulation (dt en secondes) */
  /* R8 : un appel par image (16-main.js). Relais d'endurance : plusieurs pas quand le coéquipier roule en accéléré (15zz-endurance.js) */
  update(dt) { Ambiances.tick(this, dt); Flashback.openDue(); if (Flashback.on) return Flashback.frame(dt); Moments.openDue(this); if (Replay.on.v && Replay.P.keep) return this.simStep(dt); if (!this.enduUpdate(dt)) this.frameStep(dt); },          // R10 : pendant le ralenti instantané, la course attend (rien d'autre ne tourne) ; R16 : le ralenti demandé à la manette s'ouvre ici, entre deux pas
  /* un pas : rien pendant l'écran de chargement (15zk-finitions.js), puis le pas, puis les finitions (feux libres, faux départ, jaune tenu) */
  frameStep(dt) { if (this.loadFrame() || Comptoir.tient(this, dt)) return; const prev = this.race.state; this.step(dt); this.finAfter(prev, dt); Comptoir.apres(this, dt); Flashback.record(dt); },          // flashback : l'état est copié après le pas complet (15zzl-flashback.js)
  /* le pas de course (des surcouches des lots 3 à 6 l'enveloppent encore : ambiance, catégories, stands, décor, détails, stratégie, matières) :
     départ lancé (15n-race.js), simulation, systèmes (R7), aides de course (15n), règles (15o-rules2.js), incidents (15z-incidents.js) */
  step(dt) {
    CarDetail.frame(dt);          // refonte R14 : anciennes surcouches de step, absorbées dans leur ordre : détails des voitures (15zh-details.js), avant l'image
    const prev = this.race.state; this.racePre(dt); this.simStep(dt); this.tickSystems(dt); this.racePost(dt); this.rulesPost(prev, dt); this.incStep(dt); RedFlag.tick(this);
    /* puis ambiance (15l-ambiance.js), règles des catégories (15p-cats2.js), éclats et rayures (15s-pitlife.js), décor (15zc-decor.js),
       stratégie (15zj-strategie.js), état de la piste (15zn-matieres.js) */
    this.ambStep(dt); this.catsStep(dt); this.pitlifeStep(dt); this.decorStep(dt); this.stratStep(dt); this.trackStateStep(dt);
  },
  simStep(dt) {
    if (Replay.on.v && Photo.ui) return;          // photo dans un replay : tout s'arrête, la fumée aussi
    if (Replay.on.v) {                                                    // replay : la simulation est figée, on ne fait que rejouer les positions enregistrées
      Input.update(dt); Replay.update(dt, this); this.replaySound(dt); if (!Replay.P.keep) FX.update(dt, this.camera, this.renderer.domElement.height); else Amb.brakesUpdate(this, dt); this.followView(dt); this.updateReplayUi(dt); Moments.capTick(this);
      if (Replay.P.clips && Replay.P.done) { this._rpEnd = (this._rpEnd || 0) + dt; if (this._rpEnd > 1.2) this.closeReplay(); } else this._rpEnd = 0;          // R10 : fin du résumé ou du ralenti
      return;
    }
    this.time += dt;
    const R = this.race; if (R.state !== 'menu' && !this.intro && !this.avantOpen) R.t += dt;          // R8 : la grille attend la fin de l'avant-course télé
    if (R.state === 'grid' && R.t >= 2) R.state = 'countdown';
    if (R.state === 'countdown' && R.t >= R.goTime) {
      R.state = 'green'; R.greenTime = this.time; this.player.boostT = 15;
      /* audit 8 : extinction des feux. Feux assistés (voiture bloquée) : garder l'accélérateur enfoncé pendant les feux ne donne plus un
         départ sans temps de réaction (mesuré : 0,1 s contre 0,4 à 0,8 s pour les IA, 14 m d'avance à 2 s) ; l'embrayage automatique
         prend alors 0,3 s, un temps de réaction moyen. Celui qui attend l'extinction pour accélérer part à son vrai temps de réaction. */
      const p = this.player, arr = Starts.arrested(this.startMode);
      p._rxOn = arr && !p._jump; p._rx = null; p._lD = arr && this.profile.opt.startLock !== 1 && (Input.state.throttle || 0) > 0.2 ? 0.3 : 0;
    }
    Input.setSpeed(Math.hypot(this.player.vx, this.player.vz)); if (this.race.state === 'grid' || this.race.state === 'countdown') Input.recenterTilt(dt); Input.update(dt);
    if (this.calibOpen) this.updateCalib();
    this.updateDraft(dt);
    if (R.state !== 'menu') { Weather.update(dt, R.redGrid ? R.wxT : R.state === 'green' || R.state === 'finished' ? this.time - (R.wxT0 != null ? R.wxT0 : R.greenTime) : R.state === 'qualy' ? R.t : 0); for (const c of this.cars) if (!c.gone) this.fuelStep(c, dt); 
      if (R.state === 'green' && !R.redGrid && !this.derby && !Salles.on()) { const p = this.player, n = Weather.annonce(this.time - (R.wxT0 != null ? R.wxT0 : R.greenTime), p.lastLap > 0 && p.lastLap < 1e5 ? p.lastLap : lapRace(Track.def, this.curDisc)); if (n) { this.toast(Ambiances.neige ? T('La neige arrive') : n < 2 ? T('La pluie arrive dans un tour') : T('La pluie arrive dans {n} tours', { n }), 4200); Chatter.pluie(); } } }
    for (const c of this.cars) { c.scrapeSpd = 0; c.scrapeSoft = false; c.hitCool = Math.max(0, c.hitCool - dt); if (!c.gone && c.ctrl) c.ctrl(c, dt); }
    if (Fun.active()) Fun.step(this, dt); Vif.tick(this, dt);
    Impacts.length = 0;
    const n = Math.max(1, Math.ceil(dt * PH.hz)), h = dt / n;
    for (let i = 0; i < n; i++) { for (const c of this.cars) if (!c.gone) stepCar(c, h); collideCars(this.cars); }
    const n0 = this.race.finishCount, was = this.player.finished; for (const c of this.cars) if (!c.gone) this.progress(c, dt);
    /* plusieurs voitures sur la ligne dans la même image : classées à l'instant du passage, puis seulement le bilan du joueur
       (avant : fait dès son passage, il pouvait donner les points de la place gagnée à celui qui la perdait juste après) */
    if (this.race.finishCount > n0 + 1 && !this.cars.some((c) => c.penAdded)) this.cars.filter((c) => c.finished && c.finishPos > n0).sort((a, b) => a.finishTime - b.finishTime).forEach((c, i) => { c.finishPos = n0 + i + 1; });
    if (Duo.on) Duo.endCheck(this, dt); else if (this.player.finished && !was) this.onPlayerFinish();
    { const racing = R.state === 'green' || R.state === 'finished' || R.state === 'qualy'; for (const c of this.cars) { const wasOut = c.out; Mech.step(c, dt, racing); if (c.out && !wasOut && !c.gone && !c.hs) this.carOut(c); if (c.finished && c.out && !c.dsq) { c.out = false; c.hs = true; } } Parts.update(dt, this.cars, R.flag === 'yellow'); }
    this.updateRanking();
    this.detectPasses(); this.trackObjectives(dt);
    this.processImpacts(dt);
    this.updateCaution(dt); Rules.update(this, dt); Rules.yellowPass(this, dt);
    if (R.state === 'qualy') Qualy.update(this, dt);
    PitPlay.update(this, dt); PitGame.update(this, dt);
    this.updatePits(dt);
    this.emitSmoke(dt);
    const gn = this.player && this.player.geo ? this.player.geo.attributes.position.count : 8000;
    let dentBudget = gn > 12000 ? 1 : 2;          // une ou deux déformations de carrosserie par image (le joueur d'abord), le reste aux images suivantes (avant : jusqu'à 4 d'un coup, 80 ms d'arrêt dans un carambolage)
    dentBudget -= flushDents(this.player, dentBudget);
    for (const c of this.cars) { if (c !== this.player && c.pend.length) dentBudget -= flushDents(c, dentBudget); syncCar(c, dt, this.blobs); }
    this.blobs.count = this.cars.length; this.blobs.instanceMatrix.needsUpdate = true;
    if ((R.state === 'countdown' || R.state === 'green' || R.state === 'finished') && !(R.state === 'finished' && R.endT > 4)) Replay.record(dt, this.cars);
    const p = this.player;
    if (R.state === 'green') { const sp = Math.hypot(p.vx, p.vz); if (sp > (p.topSpeed || 0)) p.topSpeed = sp; if (Weather.wet > this.maxWet) this.maxWet = Weather.wet; }
    if (R.endT >= 0) R.endT += dt;
    if (R.state === 'green' && R.finishCount > 0 && !p.finished && !p.out && !this.special) {          // le vainqueur a passé la ligne : le joueur a un tour et demi pour finir (avant : la course l'attendait sans fin s'il restait coincé)
      R.waitT = (R.waitT || 0) + dt; const w = this.cars.find((c) => c.finishPos === 1), best = w && isFinite(w.bestLap) ? w.bestLap : lapRace(Track.def, this.curDisc);
      if (R.waitT > Math.max(45, 1.5 * best + 20)) this.onTimeLimit();
    }
    ChaseCam.update(this.player, dt, this.camera); Duo.update(this, dt); Modes.update(this, dt); HudX.update(this, dt); Tuto.update(this, dt);
    FX.update(dt, this.camera, this.renderer.domElement.height * (Duo.on ? 0.5 : 1));          // écran partagé : chaque vue fait la moitié de la hauteur (avant : flammes et fumées deux fois trop grosses)
    this.sky.position.copy(this.camera.position);
    this.followView(dt);
    Sound.update(p, this.cars, R.state === 'green' || (R.state === 'finished' && !Podium.scene) || R.state === 'qualy', R.state === 'grid' || R.state === 'countdown', null); Sfx.update(this, dt); if (!Duo.on) { Chatter.update(this, dt); Radio.update(this, dt); }          /* écran partagé : pas de radio pour un seul joueur */ try { Eng.step(this, dt); } catch (e) { /* relevé de l'ingénieur seulement */ }
    this.updateHud(dt);
  },
  /* ce qui suit la caméra ou les voitures : ombres, lumière (tunnel), phares, pluie. Aussi pendant un replay, un ralenti ou un flashback
     (avant : les phares, les ombres et la pluie y restaient à l'endroit où la course s'était arrêtée) */
  followView(dt) { Look.update(this); this.weatherLook(dt); Night.update(this.cars, this.player); Rain.update(this.camera, Ambiances.neige ? 0 : Weather.rain, dt); LigneSol.update(this); },
  /* R7 : ce que les surcouches de update faisaient après chaque pas (rattrapage, fantôme, vibrations, barre d'aide, conseil quand
     on est coincé, IA du drift), y compris pendant un replay comme avant */
  tickSystems(dt) { CatchUp.update(this, dt); Ghost.update(this, dt); this.rumbleTick(dt); this.helpTick(); this.stuckTick(dt); this.driftTick(dt); this.qmTick(dt); Tele.tick(this, dt); Moments.tick(this, dt); Moments.askTick(this, dt); },          // R10 : temps forts, ralenti instantané (15zzi-temps-forts.js)          // R8 : avant-course, habillage et caméra télé

  /* ---------- accidents : chocs, dégâts, effets, drapeau jaune ---------- */
  palette(c) {
    if (!c.fxPal) c.fxPal = [rgb(c.color), rgb(c.color), rgb(c.accent), [0.1, 0.1, 0.12], [0.62, 0.65, 0.7]];
    return c.fxPal;
  },
  hurt(car, amount, rx, rz, inx, inz, ev) {
    if (car.gone) return;
    if (car === this.player && this.race.state === 'green') { const g = CFG.race.grace[Math.max(this.profile.opt.assist, this.profile.opt.brakeA)] || CFG.race.grace[0]; if (this.time - this.race.greenTime < g[0]) amount *= g[1]; }
    const wasOut = car.out, done = hitCar(car, amount, rx, rz, inx, inz);
    Mech.impact(car, ev, done, car.lastZone);
    const wx = car.x + rx, wz = car.z + rz, spd = ev.vn; Foule.choc(this, car, spd);
    if (done > 0.3) {
      const n = Math.min(14, Math.round(done * 0.5 + (spd > 10 ? 2 : 0)));
      const a = (FX.rand ? FX.rand() : Math.random()) * 6.283;          // lot 7 : direction des débris tirée de la graine (ils restent sur la piste et décident des drapeaux)
      FX.debris(wx, car.y, wz, car.vx, car.vz, Math.cos(a), Math.sin(a), spd * 0.55 + 3, n, this.palette(car), done >= 28 || spd >= 22);
    }
    const p = this.player;
    if (car === p) {
      ChaseCam.shake = Math.min(1.3, ChaseCam.shake + spd * 0.045); Sound.thud(spd); if (spd > 5) Sfx.crunch(spd);
      if (this.rumble) this.rumble('hit', clamp(spd / 25, 0.2, 1), Math.round(clamp(30 + spd * 6, 30, 220)));          // vibrations par type (15u-ui3.js)
      if (spd > 8) this.detail(done >= 25 ? 'GROS CHOC !' : 'CHOC !', 800);
    } else if (Math.hypot(car.x - p.x, car.z - p.z) < 40) { ChaseCam.shake = Math.min(1.3, ChaseCam.shake + Math.min(0.4, spd * 0.01)); Sound.thud(spd * 0.5); }
    if (car.out && !wasOut) this.carOut(car);
  },
  processImpacts(dt) {
    const st = this.stats;
    for (const ev of Impacts) {
      st.impacts++; Chatter.impact(this, ev); if (ev.vn >= 4) Replay.evt({ id: ev.a.idx, x: ev.a.x + ev.rx, z: ev.a.z + ev.rz, vx: ev.a.vx, vz: ev.a.vz, vn: ev.vn }); Moments.hit(this, ev);
      const base = damageFor(ev.vn);
      if (ev.b) {
        Rules.contact(this, ev);          // audit 8 (lot E) : les commissaires voient le choc avant les dégâts (une fois par choc, pour tout le monde)
        const ma = ev.a.mass, mb = ev.b.mass;
        this.hurt(ev.a, base * 2 * mb / (ma + mb), ev.rx, ev.rz, -ev.nx, -ev.nz, ev);
        this.hurt(ev.b, base * 2 * ma / (ma + mb), ev.rbx, ev.rbz, ev.nx, ev.nz, ev);
        FX.sparks(ev.a.x + ev.rx, ev.a.y + 0.4, ev.a.z + ev.rz, (ev.a.vx + ev.b.vx) / 2, (ev.a.vz + ev.b.vz) / 2, Math.min(14, Math.round(ev.vn * 0.8)));
      } else {
        const m = ev.mat;                                                       // matériau de la protection (04g-barriers.js) : pneus et paille absorbent
        this.hurt(ev.a, base * CFG.damage.wall * (m ? m.k : 1), ev.rx, ev.rz, ev.nx, ev.nz, ev);
        if (!m || m.hard) FX.sparks(ev.a.x + ev.rx, ev.a.y + 0.4, ev.a.z + ev.rz, ev.a.vx, ev.a.vz, Math.min(14, Math.round(ev.vn * 0.8)));
        else for (let k = 0; k < Math.min(8, 2 + ev.vn * 0.3); k++) FX.smoke(ev.a.x + ev.rx + (Math.random() - 0.5), ev.a.y + 0.5, ev.a.z + ev.rz + (Math.random() - 0.5), ev.nx * 2 + (Math.random() - 0.5) * 2, 1 + Math.random() * 1.5, ev.nz * 2 + (Math.random() - 0.5) * 2, 0.7, 1.1, m.puff[0], m.puff[1], m.puff[2], 0.7);          // poussière de paille, gomme
      }
      CarFx.impact(this, ev);          // gerbe du choc : poussière, éclats, braises, flammes (06-fx.js)
      if (ev.vn >= 10) st.heavy++;
      if (ev.vn >= 13) this.incident(ev.a, 'crash', ev.vn, ev.b);          // zone d'incident à cet endroit (15z-incidents.js)
    }
    Impacts.length = 0;
    // frottements prolongés (mur, carrosserie contre carrosserie) : étincelles et usure lente
    for (const c of this.cars) {
      if (c.gone || c.scrapeSpd < 6) continue;
      const soft = c.scrapeSoft;                                                // contre des pneus ou de la paille : ni étincelles, presque pas d'usure
      if (!soft && Math.random() < Math.min(1, c.scrapeSpd * 0.012) * dt * 60 * 0.5) FX.sparks(c.x + Math.sin(c.th) * 0.5, c.y + 0.3, c.z + Math.cos(c.th) * 0.5, c.vx, c.vz, 2);
      if (!soft) CarFx.scrape(c, dt);
      if (c.scrapeSpd > 8 && !c.fun) { const d = c.scrapeSpd * CFG.damage.scrape * dt * (c.P.armor || 1) * (soft ? 0.25 : 1); c.dz.f += d * 0.25; c.dz.l += d * 0.25; c.dz.rt += d * 0.25; c.dz.r += d * 0.25; c.dmg = Math.min(100, c.dz.f + c.dz.r + c.dz.l + c.dz.rt); Pieces.scrape(c, d); }
    }
  },
  emitSmoke(dt) {
    const cp = this.camera.position;
    for (const c of this.cars) {
      if (c.gone) continue;
      CarFx.step(this, c, dt, Math.hypot(c.x - cp.x, c.z - cp.z), Weather.wet > 0 ? wetAt(c) : 0);          // fumée de pneus, poussière et terre selon le sol, gerbes d'eau (06-fx.js)
      /* fumée des dégâts : seulement quand le moteur ou ses radiateurs sont touchés (05o-pieces.js). Avant, elle suivait le total des dégâts :
         un choc à l'arrière faisait fumer un moteur placé à l'avant */
      const Q = c.pz; if (!Q) continue;
      const e = Q.eng, k = Q.cool;
      if (e < 15 && k < 28) continue;
      const sn = Math.sin(c.th), cs = Math.cos(c.th), r = Math.random, sp = c.kind === 'kart' || c.kind === 'mower' ? 0.25 : 0.7;
      if (e >= 15) {          // moteur : fumée grise puis noire, flammes quand il est presque détruit
        c.smokeAcc += (e < 40 ? 5 : e < 65 ? 12 : e < 90 ? 22 : 32) * dt;
        const E = engineAt(c), slow = c.vx * c.vx + c.vz * c.vz < 64;          // épave arrêtée : la colonne de fumée monte plus haut
        while (c.smokeAcc >= 1) {
          c.smokeAcc -= 1;
          const hx = c.x + sn * E[2] + cs * E[0] + (r() - 0.5) * sp, hz = c.z + cs * E[2] - sn * E[0] + (r() - 0.5) * sp, hy = c.y + E[1];
          if (e >= 80 && r() < 0.3) FX.smoke(hx, hy, hz, c.vx * 0.9, 2.4, c.vz * 0.9, 0.6, 0.55, 1, 0.5 + 0.35 * r(), 0.1, 0.9, FX.KIND.FIRE);              // flammes
          else { const g = e >= 60 ? 0.13 : 0.5; FX.smoke(hx, hy, hz, c.vx * 0.92 + (r() - 0.5), 1 + r(), c.vz * 0.92 + (r() - 0.5), 0.45 + 0.5 * e / 100, slow ? 2.6 + 1.4 * r() : 1.6 + r(), g, g, g, 0.6); }
        }
      }
      if (k >= 28) {          // radiateurs percés : vapeur blanche là où ils sont (calandre, pontons d'une monoplace)
        c.stmAcc = (c.stmAcc || 0) + (k < 60 ? 4 : 9) * dt;
        const pts = Pieces.layout(c).cool, y = c.y + Math.min(0.9, engineAt(c)[1]);
        while (c.stmAcc >= 1) {
          c.stmAcc -= 1; const P = pts[(r() * pts.length) | 0];
          FX.smoke(c.x + sn * P[1] + cs * P[0] + (r() - 0.5) * 0.4, y, c.z + cs * P[1] - sn * P[0] + (r() - 0.5) * 0.4, c.vx * 0.9, 1.2 + r() * 0.6, c.vz * 0.9, 0.35, 0.9 + r() * 0.4, 0.93, 0.94, 0.96, 0.4);
        }
      }
    }
  },
  carOut(car) {                // dégâts à 100 % : le moteur lâche, la voiture est hors course
    if (this.race.state === 'qualy' && car !== this.player) { this.toast(T('#{n} {name} : voiture hors d\'usage', { n: car.num, name: car.name }), 1800); return; }          // audit 8 (lot A4) : une IA accidentée en qualifications rentre (js/15zzy-qualifs.js), sans compter pour la course
    this.stats.outs++;
    if (car !== this.player) this.detail(T('#{n} {name} : voiture hors d\'usage', { n: car.num, name: car.name }), 1800);
    else this.toast('VOITURE HORS D\'USAGE', 2500);
    Moments.crash(this, car, 'out'); this.incident(car, 'out');
  },
  incident() {
    const R = this.race; if (this.noCautions || this.noSC) return;                     // course rapide en règles simples : pas de voiture de sécurité
    if (R.state !== 'green' || this.time - R.greenTime < 8) return;       // pas de caution dans la bagarre du départ
    if (this.special && this.special.id === 'tuto') return;               // jamais de neutralisation pendant le tutoriel
    if (R.flag === 'yellow') { R.clearT = 0; return; }                    // un nouvel accident prolonge la neutralisation
    if (R.noTrigT > 0) return;
    Rules.caution(this, 'crash');                                         // drapeau jaune + voiture de sécurité
  },
  clearYellow() {
    const R = this.race;
    R.flag = 'green'; R.flagT = 0; Caution.cap = 0; R.noTrigT = 10;
    this.flagBanner = { txt: 'DRAPEAU VERT', cls: 'go', until: this.time + 1.8 }; Sound.beep(880, 0.3, 0.2);
    for (const c of this.cars) if (c.ai) c.ai.cool = Math.max(c.ai.cool, 2 + 2 * this.rand());
  },
  /* voiture conduite par quelqu'un : joueur, joueurs 2 à 4 sur le même écran, ou voiture qui roule sur une autre machine (elle seule décide de son sort) */
  human(c) { return c === this.player || !!c.net || Duo.has(c); },
  tow(c) {                     // la dépanneuse évacue l'épave : abandon
    c.gone = true; if (c.finished) c.hs = true; else c.out = true; c.group.visible = false; this.stats.tows++;          // hs : hors service après l'arrivée, elle garde sa place
    for (let k = 0; k < 10; k++) FX.smoke(c.x + (Math.random() - 0.5) * 2, c.y + 0.6, c.z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 1 + Math.random(), (Math.random() - 0.5) * 2, 1.1, 1.8, 0.5, 0.5, 0.5, 0.5);
    if (c !== this.player && !c.finished) this.detail(T('Dépanneuse : #{n} {name} abandonne', { n: c.num, name: c.name }), 1800);
  },
  updateCaution(dt) {
    const R = this.race, HWa = Track.apronLat;
    R.noTrigT = Math.max(0, R.noTrigT - dt);
    if (R.state !== 'green' && R.state !== 'finished') return;
    const grace = this.time - R.greenTime < 8;
    let blocking = false;
    for (const c of this.cars) {
      if (c.gone) continue;
      const spd = Math.hypot(c.vx, c.vz), onTrack = Math.abs(c.pj.lat) < HWa;
      c.stillT = spd < 5 ? c.stillT + dt : 0;
      if (c.out) c.outT += dt;
      if (R.flag === 'green') {
        if (!grace && !c.finished && onTrack && c.stillT > 2.5) this.incident(c, 'stopped');      // une voiture arrêtée en piste = danger
        else if (!grace && !c.finished && !c.out && !c.pit && !c.hold && !this.human(c) && c.stillT > 20) this.tow(c);      // IA coincée contre le mur, hors piste : sans incident ni dépanneuse elle y restait jusqu'à l'arrivée (audit : tondeuses sur la pelouse)
      } else {
        if (onTrack && c.stillT > 0.5 && !(c.out && c.stillT < 0.5)) blocking = true;
        // dépannage : épave hors d'usage immobile, voiture très abîmée ou bloquée trop longtemps (jamais le joueur valide)
        const stuck = c.stillT > 15 || (c.dmg >= 60 && c.stillT > 8);
        if (((c.out || c.hs) && (c.stillT > 3 || c.outT > 8)) || (stuck && !this.human(c) && !c.pit)) this.tow(c);          // jamais une voiture en réparation à son stand
      }
    }
    if (R.flag === 'yellow') {
      R.flagT += dt; R.clearT = blocking ? 0 : R.clearT + dt;
      const cMin = CFG.race.cautionMin * (R.cwhy === 'stage' ? 0.5 : R.cwhy === 'crash' ? clamp(R.laps / 30, 0.45, 1) : 1);          // course courte : neutralisation plus courte (une neutralisation de 35 s minimum mangeait un tour sur dix)
      const pitWait = R._frozen && R.cphase === 'pace' && this.time < (R._pitAllAt || 0) + 4;          // neutralisation US : la relance attend l'ouverture des stands à tous (+ marge pour rentrer)
      if (((R.flagT > cMin && R.clearT > 8) && !pitWait) || R.flagT > CFG.race.cautionMax) { if (R.cphase === 'pace') { if (!R.finishCount) Rules.beginRestart(this); } else if (!R.cphase) this.clearYellow(); }          // le vainqueur est passé : la course finit derrière la voiture de sécurité, sans relance annoncée après l'arrivée
    }
    const p = this.player;
    if (p.out && !Duo.on && R.state === 'green' && (p.stillT > 2 || p.outT > 4) && !Flashback.offerOut()) this.onPlayerOut();          // voiture hors course : un flashback est proposé d'abord (15zzl-flashback.js)
    if (Phys.fuel && p.fuel <= 0 && !p.out && !p.pit && R.state === 'green' && p.stillT > 6) { this.toast('PANNE SÈCHE', 2500); this.retirePlayer(); }      // plus d'essence : abandon
    if (Phys.fuel && R.state === 'green') for (const c of this.cars) if (c !== p && (c.ai || Duo.has(c)) && !c.out && !c.gone && !c.absent && !c.finished && !c.pit && c.fuel <= 0 && c.stillT > 6) { c.out = true; c.retired = true; this.detail(T('Panne sèche : #{n} {name} abandonne', { n: c.num, name: c.name }), 2200); }          // A35 : panne sèche symétrique pour les adversaires
  },
  /* ---------- stands : demande, entrée, réparation, sortie ---------- */
  /* ce que fait la commande « Menu rapide · limiteur » en ce moment : 'game' le mini-jeu des mécanos, 'lim' le limiteur (stands pilotés, dans la voie), '' le menu */
  pitCtx() {
    const p = this.player; if (!p || this.paused) return ''; if (PitGame.on) return 'game';
    return !Duo.on && this.profile.opt.pitmode === 1 && this.race.state === 'green' && !p.out && !p.pit && Rules.pits() && Track.inPit(p.pj.s, p.pj.lat) ? 'lim' : '';
  },
  /* E, Y dans la voie, bouton MENU. Elle ne demande jamais un arrêt en course : cela se fait dans le menu rapide, et là seulement (15zzc-mfd.js) */
  pitAct() {
    const p = this.player, k = this.pitCtx();
    if (k === 'game') { PitGame.press(this); return; }
    if (k === 'lim') { p.limiter = !p.limiter; this.toast(p.limiter ? 'Limiteur activé' : 'Limiteur coupé', 1000); return; }
    if (this.qualy && Input.state.touch) { MFD.toggle(this, 0); return; }          // au doigt : RENTRER est dans l'encart des qualifications, MENU ouvre le menu
    if (this.qualy || Duo.on) { this.togglePit(); return; }          // qualifications : retour au garage ; écran partagé : pas de place pour un menu par joueur
    MFD.toggle(this, 0);
  },
  /* la demande d'arrêt elle-même, depuis le menu rapide */
  togglePit() {
    const p = this.player;
    if (this.derby || !Rules.pits() || !Sport.of(this).laps) { this.toast(T('Pas de stands dans cette épreuve'), 1400); return; }
    if (!Duo.on && this.profile.opt.pitmode === 1 && this.race.state === 'green' && !p.out) {                     // stands pilotés : simple annonce, le joueur entre lui-même (écran partagé : pilote auto pour tout le monde)
      this.pitReq = !this.pitReq; this.toast(this.pitReq ? T('Box ! Entre dans la voie des stands, limiteur ({k}), arrête-toi dans ta boîte', { k: pitKeyTxt() }) : 'Arrêt annulé', 2400); return;
    }
    if (this.qualy && this.qualy.gar && (this.qualy.phase === 'out' || this.qualy.phase === 'lap')) { Qualy.skip(this); return; }          // qualifications : retour au garage
    if (p.out || p.gone || p.finished || !(this.race.state === 'green' || (Duo.on && (this.race.state === 'grid' || this.race.state === 'countdown')))) return;          // écran partagé : on peut demander son arrêt dès la grille
    if (p.pit) { this.toast('Déjà aux stands', 900); return; }
    this.pitReq = !this.pitReq;
    this.toast(this.pitReq ? 'Stand demandé : le pilote auto entre au prochain passage devant les stands' : 'Arrêt aux stands annulé', 1800);          // audit 4 : avant « entrée en fin de virage 4 », faux hors des ovales
  },
  /* gommes d'un adversaire : pluie si la piste est mouillée, sinon un mélange tendre / medium / dure */
  /* départ sous la pluie : l'équipe monte les pneus pluie du joueur, comme pour les autres (avant : il partait en slicks sur piste détrempée, seul, sans qu'on lui dise). Un choix de pneus pluie déjà fait est gardé */
  departComp(k) { const w = Tyres.dry() || Tyres.rain(k) ? null : Tyres.best(Weather.rain > 0.3 ? Math.max(Weather.lineWet(), 0.5) : Weather.lineWet()); return w == null ? k : w; },
  aiComp() { if (!Tyres.dry()) { const lw = Weather.lineWet(), k = Tyres.best(Weather.rain > 0.3 ? Math.max(lw, 0.5) : lw); if (lw > 0.17 && k != null) return this.rand() < 0.85 || lw > 0.6 ? k : 1; if (Weather.rain > 0.1 && this.rand() < 0.5) return Tyres.inter() ? 4 : 3; } const r = this.rand(); return Tyres.fold(r < 0.25 ? 0 : r < 0.75 ? 1 : 2); },
  fuelStep(c, dt) {            // consommation : plein gaz et pleine vitesse = FUEL.rate L/s
    if (!Phys.fuel || c.out || (c.pit && c.pit.stage === 'service')) return;
    const v = Math.hypot(c.vx, c.vz); c.fuel = Math.max(0, c.fuel - FUEL.rate * RaceK.fuel * (c.P.fuelK || 1) * PU.fuelK(c) * (0.35 + 0.65 * c.thr) * (0.5 + 0.5 * Math.min(v / 70, 1)) * dt);
  },
  /* carburant à ajouter à l'arrêt : le joueur suit son plan (auto = juste de quoi finir + marge), les adversaires toujours « auto » */
  fuelAdd(c) {
    if (!Phys.fuel || RaceK.noRefuel) return 0;
    const R = this.race, left = Math.max(0, R.laps - (c.lapNo - 1)), per = c.fuelPerLap || FUEL.rate * RaceK.fuel * 0.8 * lapRace(Track.def, this.curDisc), room = FUEL.tank - c.fuel;
    const auto = Math.max(0, (left + 0.6) * per - c.fuel);
    if (c === this.player && !Duo.on) { const f = this.plan.fuel; return clamp(f === 1 ? room : f === 2 ? Math.min(room, FUEL.tank / 2) : f === 3 ? 0 : auto, 0, room); }
    return clamp(auto, 0, room);
  },
  aiWantsPit(c) {
    const R = this.race;
    if (c === this.player || c.pit || c.finished || c.out || c.gone || !c.ai || this.derby) return false;          // derby : on ne s'arrête pas, on se percute (audit 6)
    if (c.flat && c.lapNo <= R.laps) return true;
    if (c.pen && c.lapNo <= R.laps && R.flag === 'green') return true;                                                  // pénalité : passage par les stands                                                                     // crevaison : on rentre tout de suite
    if (c.heat > 126 && c.lapNo - c.lastPitLap >= 2 && c.lapNo <= R.laps - 1) return true;                            // moteur qui chauffe : on nettoie la calandre
    if (Phys.fuel && !RaceK.noRefuel && c.lapNo - c.lastPitLap >= 2) { const per = c.fuelPerLap || FUEL.rate * RaceK.fuel * 0.8 * lapRace(Track.def, this.curDisc), need = (Math.max(0, R.laps - (c.dist || 0) / Track.total) + 0.4) * per; if (c.fuel < per * 1.2 && c.fuel < need) return true; }   // carburant : on rentre quand il n'y en a plus assez pour finir (le moment de l'arrêt dans la fenêtre : 15zj-strategie.js)
    const lw = Weather.wet > 0 ? Weather.lineWet() : 0;
    const change = !Tyres.dry() && !Tyres.locked(this), wetT = Tyres.rain(c.comp);
    if (change && (c.comp === 4 ? lw > 0.62 : !wetT && lw > (Weather.rain > 0.1 ? (Tyres.inter() ? 0.35 : 0.5) : 0.65)) && c.lapNo - c.lastTyreLap >= 2 && c.lapNo <= R.laps - 1) return true;          // piste détrempée : pneus pluie
    /* la trajectoire sèche : retour aux slicks, chacun à son heure (l'agressif tente tôt, le prudent attend que ce soit sûr), et pas pour un ou deux
       tours sauf si les pneus pluie ont fondu. lastTyreLap : dernier vrai changement de pneus (boîte manquée, pénalité purgée : elle revient au tour suivant) (avant : tous ensemble, une fois la piste entière sèche) */
    if (change && wetT && lw < 0.05 + 0.27 * clamp(c.ai.aggr || 0, 0, 1) && Weather.rain < 0.05 && c.lapNo - c.lastTyreLap >= 2 && c.lapNo <= R.laps - (c.tire > 0.75 ? 1 : 3)) return true;
    if (c.lapNo > R.laps || (c.lapNo > R.laps - 2 && c.dmg < 60)) return false;     // pas pour la dernière ligne droite (sauf voiture très abîmée)
    if (c.lapNo - c.lastPitLap < 3) return false;
    return c.dmg >= (R.flag === 'yellow' ? 15 : 30 + 14 * c.ai.aggr);                // les prudents rentrent plus tôt ; sous drapeau jaune, on en profite
  },
  twoTyres(c) { return !!(c.ai && c.ai.strat === 'two' && c.dmg < 20) && (Tyres.locked(this) || Tyres.rain(c.comp) === (Tyres.best(Weather.lineWet()) != null)); },          // stratégie « 2 pneus » (arrêt express) ; jamais pour passer des pneus pluie aux slicks ou l'inverse (avant : la voiture repartait avec les mêmes)
  serviceTime(c) {
    let t;
    if (this.twoTyres(c)) t = Math.max(1.6, this.fuelAdd(c) * FUEL.pitSec, CFG.pit.base * 0.6);       // 2 pneus seulement : arrêt express
    else {
      const L = c === this.player ? this.profile.up.crew : 0, U = CFG.eco.up.crew;
      const tires = Math.max(1.2, CFG.pit.base - U.stop * L) + Math.max(0.04, CFG.pit.perPct - U.perPct * L) * (c.P.repairK || 1) * c.dmg;
      t = Math.max(tires * (c.P.pitK || 1), this.fuelAdd(c) * FUEL.pitSec * (1 - 0.05 * L));      // gommes et réparations ; le carburant se remplit en parallèle
    }
    t = Math.max(t, pitMinOf(this.curDisc && this.curDisc.id));          // A27/N-A4 : minimum d'arrêt dans tous les cas, 2 pneus compris, IA comprises
    /* pénalité en secondes : purgée à l'arrêt, la voiture attend avant le travail (une seule fois par arrêt, même si la durée est
       recalculée) ; hors arrêt, l'estimation du plan d'arrêt la compte. Audit 8 (lot E) : avant, surcouche de 15zw-monoplaces.js */
    const P = c.pit;
    if (P && P.stage === 'service') {
      if (!P.penS && c.penS > 0) { P.penS = c.penS; c.penS = 0; if (c === this.player) this.toast(T('Pénalité de {s} s purgée pendant l\'arrêt', { s: P.penS }), 2400); }
      if (P.penS) t += P.penS;
    } else if (c.penS > 0) t += c.penS;
    return t;
  },
  /* point d'attente dans la voie (zone commune pleine) : avant la première place, en file */
  pitHoldS(c) {
    const PT = CFG.pit; let rank = 0;
    for (const o of this.cars) if (o !== c && o.pit && o.pit.queue && !o.gone && Track.sSigned(o.pj.s) > Track.sSigned(c.pj.s)) rank++;
    return Math.max(PT.laneStart + 4, PT.stall0 - PT.gap * 0.5 - 8 - rank * 7);
  },
  laneClear(c) {               // personne qui arrive dans la voie juste derrière la boîte
    const sS = c.pit.sStall;
    for (const o of this.cars) {
      if (o === c || o.gone || o.out || (o.pit && o.pit.stage === 'service')) continue;
      const so = Track.sSigned(o.pj.s);
      if (so > sS - 25 && so < sS + 4 && o.pj.lat > CFG.pit.laneIn - 1.5 && o.pj.lat < CFG.pit.laneOut + 0.5 && o.vs > 1) return false;
      /* celle qui vient de passer et freine pour une boîte juste devant la mienne : repartir maintenant, c'était l'emboutir (elle finissait contre
         le mur des garages, sans service) */
      if (o.pit && o.pit.stage === 'in' && !o.pit.pass && so > sS - 25 && so < o.pit.sStall && o.pit.sStall > sS && o.pit.sStall < sS + 30 && o.vs > 1) return false;
    }
    return true;
  },
  startPit(c, ss) {
    const PT = CFG.pit; if (PT.none) return;
    let k = Pit.stallOf(c), queue = false;
    const dt = !!(c.pen && c.pen.k === 'dt'), sg = !!(c.pen && c.pen.k === 'sg');          // audit 8 (lot E) : passage par les stands (sans arrêt) ou stop-and-go (arrêt à sa boîte, sans intervention)
    if (PT.pool && !dt) { k = PitLayout.take(this, c); if (k < 0) queue = true; }        // zone commune : première place libre, sinon on attend son tour dans la voie
    c.pit = { stage: 'in', stall: queue ? -1 : k, sStall: queue ? this.pitHoldS(c) : Pit.stallS(k), t: 0, dur: 0, age: 0, lat0: c.pj.lat, takeS: ss, pass: dt, sg, queue };      // pénalité : passage sans arrêt
    if (c === this.player) {   // le joueur est pris en charge jusqu'à la sortie
      AI.make(c, this.rng, c.pj.lat, false); c.ai.skill = 0.9; c.ai.aggr = 0.3;
      c.ctrl = (cc, dt) => AI.control(cc, dt, this); this.pitReq = false;
      this.flagBanner = { txt: 'STANDS', cls: 'fin', until: this.time + 1.4 };
    } else if (Duo.has(c) || !c.ai) {        // joueur 2 à 4 (écran partagé) : même prise en charge, le volant lui est rendu à la sortie
      c._humanCtrl = Duo.ctrlOf(c) || c.ctrl; AI.make(c, this.rng, c.pj.lat, false); c.ai.skill = 0.9; c.ai.aggr = 0.3;
      c.ctrl = (cc, dt) => AI.control(cc, dt, this); if (typeof Duo !== 'undefined') Duo.pitStarted(c);
    } else c.ai.lat = c.pj.lat;
  },
  leavePit(c, done) {
    if (!c.pit) return;
    c.hold = false;
    const man = !!c.pit.manual;
    if (c.pit.penS && c.pit.stage === 'service') c.penS = (c.penS || 0) + c.pit.penS;          // audit 8 (lot E) : arrêt abandonné avant la fin, la pénalité en secondes reste due
    PitCrew.hide(c.pit.stall); c.pit = null; PitLayout.free(this, c);
    if (done) { c.pitStops++; c.lastPitLap = c.lapNo; this.stats.pits++; }
    if (c === this.player) { c.ctrl = this.playerCtrl; c.ai = null; if (!man || !done) this.toast(done ? 'Sortie des stands : à toi !' : 'Arrêt interrompu', 1600); }
    else if (Duo.has(c) || c._humanCtrl) { c.ctrl = Duo.ctrlOf(c) || c._humanCtrl; c._humanCtrl = null; c.ai = null; }          // joueur 2 à 4 : volant rendu
  },
  repair(c) {                  // carrosserie, mécanique et pneus remis à neuf (payant pour le joueur)
    const pl = this.plan, add = c.pit && c.pit.fuelAdd || 0, isP = c === this.player;
    const cost = isP && !Duo.on ? Math.round((c.dmg * CFG.eco.repairPerPct + CFG.eco.tireChange) * (1 - CFG.eco.up.crew.repair * this.profile.up.crew)) + COMP[pl.comp].price + Math.round(add * FUEL.price) : 0;
    const twoT = !isP && this.twoTyres(c), tw = c.tire;
    c.lastTyreLap = c.lapNo; const dmg0 = c.dmg; c.resetDamage(); if (dmg0 > 40) { c.dmg = Math.round((dmg0 - 40) * 0.3); c.gd = c.dmg * 0.4; c.sf = c.dmg * 0.3; if (isP) this.toast(T('Gros dégâts : réparation partielle, il reste {d} %', { d: c.dmg }), 3000); } else c.gd = c.sf = 0; c.tire = twoT ? tw * 0.5 : 0; c.comp = Duo.isHuman(c) ? (Duo.nextComp(c) != null ? Duo.nextComp(c) : Duo.autoComp(c)) : isP ? pl.comp : Tyres.locked(this) ? c.comp : this.aiComp(); c.tt = COMP[c.comp].topt - 22; c.fuel = Math.min(FUEL.tank, c.fuel + add); c.fuelAtLap = c.fuel;          // joueur 2 à 4 (écran partagé) : sa gomme, ou celle qu'il faut selon la pluie
    if (isP && c.S) { c.S.df = clamp(c.S.df + pl.df, -5, 5); c.S.press = clamp(c.S.press + pl.press, -5, 5); pl.df = pl.press = 0; }       // réglages ajustés pendant l'arrêt
    if (c === this.player) { const paid = this.spend(Math.round(cost * this.pitK())); this.detail(paid > 0 ? T('Réparation terminée · −{m}', { m: fmtMoney(paid) }) : T('Réparation terminée'), 2400); }
  },
  updatePits(dt) {
    const R = this.race, PT = CFG.pit;
    for (const c of this.cars) {
      if (c.gone) { if (c.pit) this.leavePit(c, false); continue; }       // épave dépannée en pleine procédure : on libère la boîte et l'équipe
      if (c.pit) {
        const p = c.pit, ss = Track.sSigned(c.pj.s), spd = Math.hypot(c.vx, c.vz);
        p.age += dt;
        if (c.out || p.age > 90 + (PT.endS - PT.takeS) / PT.limit) { this.leavePit(c, false); continue; }       // épave ou arrêt qui s'éternise : on abandonne la procédure
        if (p.stage === 'in') {
          if (p.queue) {                                                         // zone commune pleine : on patiente au point d'attente, puis on prend la place qui se libère
            const k = PitLayout.take(this, c);
            if (k >= 0) { p.queue = false; p.stall = k; p.sStall = Pit.stallS(k); p.jamT = 0; }
            else { p.sStall = this.pitHoldS(c); if (ss > p.sStall + 6) { c.lastPitLap = c.lapNo; this.leavePit(c, false); } continue; }
          }
          const d = p.sStall - ss, inArea = c.pj.lat > Track.apronLat;
          /* audit 8 (lot E) : entrée de la voie manquée (une voiture à côté l'empêchait de se rabattre) : on renonce et on repart, plutôt que
             de s'arrêter à la hauteur de sa boîte EN PLEINE PISTE (banc penal.js : un stop-and-go purgé sur la piste, drapeau jaune, et le
             stop-and-go à refaire). Elle retentera au tour suivant */
          /* audit 8 (lot E) : sortie de piste du côté opposé aux stands, avant la voie (erreur, direction faussée par un choc) : on renonce,
             plutôt que de traverser toute la piste en biais vers la voie sous le nez des voitures lancées (banc penal.js, C4 : une voiture
             détruite à 205 km/h). La reprise prudente de l'IA prend le relais ; elle retentera au tour suivant */
          if (ss < PT.laneStart && c.pj.lat * (Math.sign(PT.lat) || 1) < -(Track.HW + 1)) { if (c === this.player) this.toast(T('Entrée des stands manquée'), 1800); this.leavePit(c, false); continue; }
          if (ss > PT.laneStart + 5 && ss < p.sStall + 25 && (c.pj.lat < Track.HW + 0.3 || (!inArea && spd < 6))) { if (c === this.player) this.toast(T('Entrée des stands manquée'), 1800); this.leavePit(c, false); continue; }          // encore sur la piste après le début de la voie, ou presque arrêtée avant l'accotement
          p.waitT = (spd < 0.3 && Math.abs(d) < 6 && inArea) ? (p.waitT || 0) + dt : 0;      // garde-fou : arrêtée près de sa boîte depuis 3 s => le service commence (dans la voie seulement)
          p.jamT = (spd < 0.5 && Math.abs(d) > 6) ? (p.jamT || 0) + dt : 0;        // garde-fou : arrêtée loin de sa boîte (entrée de voie bloquée, mur) depuis 12 s => on abandonne l'arrêt et elle repart en course (audit : IA figée à l'entrée des stands sur la Pelouse du Comté et à Port)
          if (p.jamT > 12) { c.lastPitLap = c.lapNo; this.leavePit(c, false); continue; }
          if (!p.pass && ((spd < 0.8 && Math.abs(c.pj.lat - PT.stallLat) < 3.5 && d < 3 && d > -4) || p.waitT > 3)) {          // audit 8 (lot E) : jamais pendant un passage par les stands (retenue dans la voie à hauteur de sa boîte, la voiture était servie : banc penal.js, C1)
            p.stage = 'service'; p.t = 0; p.fuelAdd = p.sg ? 0 : this.fuelAdd(c); p.dur = p.sg ? Rules.SG_STOP : this.serviceTime(c) + (c.tm >= 0 && this.cars.some((o) => o !== c && o.tm === c.tm && o.pit && o.pit.stage === 'service') ? 2.5 : 0);
            if (c !== this.player && !p.sg) p.dur = Math.max(pitMinOf(this.curDisc && this.curDisc.id) + (p.penS || 0), p.dur + (this.rand() - 0.38) * 1.7);          // A30/A48 : l'équipe IA aussi peut gagner ou perdre du temps, comme ton mini-jeu          // A48 : file d'équipe réelle, le deuxième attend l'équipe
            if (c === this.player) { if (p.sg) this.toast(T('Stop-and-go : {s} s sans intervention', { s: Rules.SG_STOP }), 1800); else { this.detail(T(c.dmg > 3 ? 'Réparation : {s} s' : 'Arrêt : {s} s', { s: Math.round(p.dur) }), 1500); if (!Duo.on) PitGame.start(this); } }          // audit 7 · écran partagé : pas de mini-jeu pour un seul joueur : « Réparation » s'affichait même sans aucun dégât
          } else if (ss > p.sStall + 25) p.stage = 'out';                       // boîte manquée : on repart sans service
        } else if (p.stage === 'service') {
          p.t += dt; const wait = p.sg ? Infinity : p.penS || 0;          // pénalité en secondes, stop-and-go : l'équipe attend à côté de la voiture
          if (p.t < wait) PitCrew.ready(p.stall, c, 0); else PitCrew.show(p.stall, c, p.t - wait);
          if (p.t >= p.dur && !this.laneClear(c) && c === this.player && !p._unsafeSaid) { p._unsafeSaid = true; this.detail(T('Attends : une voiture arrive dans la voie (sortie dangereuse interdite)'), 2200); }
          if (p.t >= p.dur && this.laneClear(c)) {
            if (p.sg) { if (c.pen) c.pen.stopped = true; } else this.repair(c);
            PitCrew.leave(p.stall, c); p.stage = 'out';
            if (c === this.player && p.assist) { c.ctrl = this.playerCtrl; c.ai = null; c.hold = false; c.limiter = Math.max(this.profile.opt.assist, this.profile.opt.brakeA) >= 1; this.toast(T('C\'est reparti : sors des stands au limiteur'), 1800); }      // stands pilotés : on rend le volant dès la fin du service
          }
        } else { if (!p._linePen && ss > PT.laneStart && ss < PT.laneEnd - 5 && Math.abs(c.pj.lat) < Track.HW - 0.5 && spd > PT.limit * 0.8) { p._linePen = true; Rules.penalize(this, c, 'pitline', { k: 5 }); if (c === this.player) this.toast(T('Ligne de sortie des stands franchie trop tôt : pénalité'), 3000); } if (ss > PT.endS) this.leavePit(c, !p.miss); }          // A28 : ligne de sortie sanctionnée
        continue;
      }
      if (c.ai && c !== this.player && !c.out && !this.derby && R.state === 'green' && c.stillT > 6 && Track.inPit(c.pj.s, c.pj.lat)) { const ss = Track.sSigned(c.pj.s); if (ss > PT.laneStart && ss < PT.laneEnd) { c.pit = { stage: 'out', stall: -1, sStall: ss, t: 0, dur: 0, age: 0, lat0: c.pj.lat, takeS: ss, pass: true, miss: true }; continue; } }          // arrêt abandonné, coincée dans la voie : on la guide jusqu'à la sortie (avant : la dépanneuse l'enlevait au bout de 20 s)
      const pitOpen = Rules.pitOpenFor(this, c);
      if (!pitOpen && c === this.player && this.pitReq && R.flag === 'yellow' && (!this._pitClosedSaid || this.time - this._pitClosedSaid > 8)) { this._pitClosedSaid = this.time; const msg = T(R._pitPhase === 'lead' ? 'Stands ouverts seulement pour le tour du leader : attends' : 'Stands fermés pendant la neutralisation : attends l\'ouverture'); if (Duo.on) Duo.say(0, msg, 2.6); else this.toast(msg, 2600); }
      const want = !pitOpen ? false : c === this.player ? this.pitReq && (Duo.on || this.profile.opt.pitmode !== 1) : Duo.has(c) ? Duo.wantsPit(this, c) : c.ai ? this.aiWantsPit(c) : false;          // A45 : stands fermés puis ouverts par phases sous neutralisation US (Rules.pitOpenFor) · écran partagé avant IA (pas d'IA fantôme)
      if (want && R.state === 'green' && !c.out && !this.derby) {
        const ss = Track.sSigned(c.pj.s);
        if (ss >= PT.takeS && ss < PT.takeS + 70) this.startPit(c, ss);       // fenêtre de prise en charge : assez tôt pour freiner et traverser la piste
      }
    }
    PitCrew.step(dt); PitCrew.flush();
  },
  /* ---------- économie : profil, améliorations, dépassements, contrats, règlement de course ---------- */
  /* applique les réglages du joueur : difficulté, dégâts, qualité graphique, son */
  applyOptions() {
    const o = this.profile.opt, d = CFG.diff[o.diff], C = CFG.career;
    if (this.mode === 'career') {
      const cr = this.career, dv = C.divs[cr.div] || C.divs[0], v = Career.venue(cr), dk = diffFromSkill(Career.level(cr)), pk = diffFromSkill(cr.skill);          // pk : les gains suivent le niveau choisi, pas la catégorie (sa part est déjà dans ecoOf)
      this.venue = v;
      Diff.line = dk.line; Diff.pace = dv.pace * dk.pace * (1 + (o.coach ? cr.coach.adj : 0)); Diff.mist = dv.mist * dk.mist * v.mist; Diff.prog = 1; Diff.pay = dv.pay * pk.pay * v.pay * ecoOf(cr);         // division × niveau choisi × manche × échelle de la catégorie
      Cond.grip = v.grip; Cond.wear = v.wear; Cond.mist = v.mist; Cond.pay = v.pay; Cond.pts = v.pts;
    } else {
      this.venue = null;
      const dk = diffFromSkill(o.skill == null ? [25, 50, 75][o.diff] : o.skill); Diff.pace = dk.pace; Diff.mist = dk.mist; Diff.prog = dk.prog; Diff.pay = dk.pay; Diff.line = dk.line;
      Cond.grip = Cond.wear = Cond.mist = Cond.pay = Cond.pts = 1;
    }
    Diff.dmg = CFG.dmgLevels[o.dmg];
    setPhysMode(this.mode === 'career' ? this.career.phys : o.phys);
    this.applyScene(Salles.sky(this.raceSky()));
    const IN = Input.cfg, kc = KCURVES[o.kcurve];
    IN.sens = SENS[o.sens]; IN.dead = DEADZ[o.dead]; IN.ret = RETS[o.ret]; IN.curve = kc[0]; IN.speedK = kc[1]; IN.padK = PADK[o.padk]; IN.tiltRange = TILTK[o.tiltk]; IN.tiltInv = !!o.tiltinv;
    Input.setTilt(o.scheme === 4);
    const lg = o.lang === 2 ? 'en' : o.lang === 1 ? 'fr' : detectLang();
    if (lg !== I18N.lang) {
      const va = () => { setLang(lg); this.relang(); }; this._lg = lg;
      if (lg === 'en' && !Paquets.pret('en')) chargeAnglais().then(() => { if (this._lg === 'en') va(); }); else va();
    }
    Assist.level = o.assist; Assist.brake = o.brakeA; this.player.esp = o.esp | 0; this.player.absOff = !o.abs; this.player.tcOff = 2 - o.tc; this.player.manual = o.gearbox === 1;          // lot B : aide de stabilité
    Sound.setMix({ eng: volOf(o.veng), fx: volOf(o.vfx), mus: volOf(o.vmus, 60) });
    const B = document.body, st = document.documentElement.style;
    B.classList.toggle('arrows', o.scheme === 1); B.classList.toggle('slide', o.scheme === 2); IN.wheelMax = [1.22, 1.75, 2.62][o.wheelang == null ? 1 : o.wheelang]; B.classList.toggle('lefty', !!o.hand); B.classList.toggle('autogas', !!o.autogas);
    st.setProperty('--ts', TSIZES[o.tsize]); st.setProperty('--to', TOPACS[o.topac]); st.setProperty('--hs', hudScale(o));
    this.applyQuality(); this.applyLod(); Look.apply(this, this.lookLevel()); this.applyDraw();
    B.classList.toggle('showfps', !!o.showFps);
    B.classList.toggle('nomap', !o.map); B.classList.toggle('manual', o.gearbox === 1);
    for (let i = 0; i < 3; i++) { B.classList.toggle('cb' + i, (o.cb || 0) === i); B.classList.toggle('txt' + i, (o.txt || 0) === i); }
    /* N-B5/B68 : le système ne décide qu'au premier profil (optDefaults) ; un « Non » explicite n'est plus écrasé à chaque session */
    B.classList.toggle('lessmotion', !!o.motion); B.classList.toggle('motion-ok', !o.motion); B.classList.toggle('onehand', !!o.onehand && Input.state.touch); if (o.onehand && Input.state.touch) B.classList.add('autogas');
    $('spdUnit').textContent = o.units ? 'mph' : 'km/h';
  },
  /* pluie : ciel plus gris, visibilité réduite, lumière plus faible, asphalte sombre quand il est mouillé */
  weatherLook(dt) {
    const L = this.look; if (!L) return; const q = Weather.rain, r = Weather.gris(), w = Weather.wet, f = this.scene.fog;
    this.scene.background.copy(L.bg).lerp(GREY, 0.55 * r); f.color.copy(this.scene.background); f.far = Math.min(2900 * (1 - Math.max(0.8 * q, 0.6 * r)) * (L.fog || 1), (this.drawFar || 4500) * 0.92); f.near = Math.min(700 * (1 - Math.max(0.9 * q, 0.55 * r)) * (L.fog || 1), f.far * 0.45);          // brume légère à l'aube
    this.hemi.intensity = L.hemi * (1 - 0.2 * r) * LUX; this.sun.intensity = L.sun * (1 - 0.65 * r) * LUX; this.sky.material.color.copy(L.tint).lerp(GREY, 0.45 * r);
    this._hemiB = this.hemi.intensity; this._sunB = this.sun.intensity;          // lumière de base : tunnels et salles la corrigent à partir d'elle (15r-tracks3.js), jamais à partir de leur propre correction
    const wm = this.envGroup.children[0]; if (wm && wm.material && !this.fond) wm.material.color.setScalar(lin(1 - 0.22 * w));
  },
  /* ambiance lumineuse de la manche (jour, crépuscule, piste chaude, couvert, nuit) */
  applyScene(id) {
    const k = CFG.career.skies[id] || CFG.career.skies.day;
    this.scene.background.setHex(k.bg); this.scene.fog.color.setHex(k.bg);
    this.hemi.intensity = k.hemi * LUX; this.hemi.color.setHex(id === 'night' ? 0x9fb0e0 : 0xffffff); this.hemi.groundColor.setHex(id === 'night' ? 0x4a5a4a : k.sol || 0x8ea083); this.sun.intensity = k.sun * LUX; this.sun.color.setHex(k.sunCol);          // nuit : lumière ambiante bleutée et faible
    this.sky.material.color.setHex(k.tint); if (this.clouds) { this.clouds.material.color.setHex(k.tint); this.clouds.material.opacity = id === 'night' ? 0.35 : id === 'grey' ? 0.95 : 0.85; }
    this.look = { bg: new THREE.Color(k.bg), tint: new THREE.Color(k.tint), hemi: k.hemi, sun: k.sun, fog: k.fog || 1, night: id === 'night' };
    Night.apply(id === 'night');
  },
  applyQuality() {
    const P = this.perf, q = this.profile.opt.quality, dpr = window.devicePixelRatio || 1;
    P.adaptive = q === 0 && !/[?&]fixedres=1/.test(location.search);
    const gc = Gfx.conf(this.profile.opt); P.max = gc.ss && !Gfx.touch() ? Math.min(dpr * gc.ss, Math.max(dpr, 2)) : Math.min(dpr, gc.ratio);       // Ultra bas 0,5× · Bas 0,8× · Moyen et Haut 1,25× · Très haut 1,5× · Hyper : jusqu'à 2× · Hyper Max : 1,5× l'écran (au plus 2× ou la définition de l'écran, pas sur téléphone : son écran est déjà très fin)
    const r = q === 0 ? Math.min(P.ratio, P.max) : P.max;
    if (Math.abs(r - P.ratio) > 1e-3) { P.ratio = r; this.renderer.setPixelRatio(r); this.resize(); }
    { const caps = this.renderer.capabilities; AnisoTex.level(Math.min(gc.aniso || 4, caps.getMaxAnisotropy ? caps.getMaxAnisotropy() : 1)); }          // refonte R15
  },
  /* audit 8 (lot G) : course rapide dans une écurie (réglage « Ton écurie ») ; −1 : tu cours pour ton compte */
  quickMate(tm, seat) { const L = LIVERIES[2 * tm + (seat === 2 ? 0 : 1)]; return L ? L[3] : ''; },          // audit 8 (lot G) : ton coéquipier en course rapide (volant n° 1 : le deuxième pilote de l'écurie ; n° 2 : le premier)
  quickTeam() { const q = this.mode === 'quick' && !this.special && !this.netRun && Save.quick ? Save.quick.last : null; return q && q.tm > 0 && q.tm <= Meta.NT ? q.tm - 1 : -1; },
  speedOut(v) { return Math.round(v * (this.profile.opt.units ? 2.23694 : 3.6)); },
  payScale() { const c = this.mode === 'career' ? this.career : null; return (c && Pilote.on(c) ? Patron.share(this) * Argent.durK(c) : this.race.laps * Track.def.lapEst / 355) * Diff.pay; },          // volet C : en carrière, les gains suivent la durée choisie (Argent.durK ; un sprint paie au prorata) ; histoire : 355 s = 10 tours de l'ovale moyen
  pitK() { const c = this.mode === 'career' ? this.career : null; return !c || c.storyKey ? 1 : Argent.pilot(c) ? 0 : ecoOf(c); },          // prix d'un arrêt aux stands : rien pour un pilote sous contrat (l'écurie paie), à l'échelle de la caisse pour un patron
  /* audit 8 (lot G) : les deux voitures d'un pilote-patron sortent du même atelier. Pour chaque qualité, la moins bonne rattrape les deux
     tiers de son retard sur l'autre : ton garage et ta R&D aident la deuxième, et l'usine aide la tienne quand le garage est en retard */
  bossKey() { const c = this.career; return this.curDisc ? this.curDisc.id + ':' + c.cat + ':' + c.season + ':' + c.boss.car + ':' + c.boss.mate.n : ''; },
  /* numéros de course : ceux des voitures. Un pilote-patron qui conduit sa voiture n° 2 prend le numéro de celle-ci, et l'autre pilote le sien */
  bossSeat2() { const c = this.mode === 'career' && !this.special ? this.career : null; return !!c && Patron.on(c) && c.boss.car === 1; },
  carNum(c) {
    if (this.netRun) return c === this.player ? this.root.meta.paint.num : c.num; const two = this.bossSeat2(), m = two ? Meta.mateOf(this.career) : 0;
    return c === this.player ? (two ? LIVERIES[(m - 1) % LIVERIES.length][2] : this.root.meta.paint.num) : two && c.id === m ? this.root.meta.paint.num : LIVERIES[(c.id - 1) % LIVERIES.length][2];
  },
  bossCars() {
    const cr = this.career, m = this.cars[Meta.mateOf(cr)], me = this.player, B = CFG.carBase;
    const plus = (car, x) => { for (const k of ['vMax', 'grip', 'accel', 'brake']) car.P[k] *= 1 + x[k] / B[k]; car.P.wear *= 1 - x.wear; car.P.armor *= 1 - x.armor; };          // les pièces qu'une seule des deux voitures a reçues
    if (!m || !m.ownP || m.ownP.of !== this.bossKey()) { plus(me, Dev.extra(cr, 0)); return; }
    for (const k of ['vMax', 'grip', 'accel', 'brake']) { const a = me.P[k], b = m.ownP[k]; me.P[k] = a < b ? a + (b - a) * 2 / 3 : a; m.P[k] = b < a ? b + (a - b) * 2 / 3 : b; }
    m.P.wear = m.ownP.wear; m.P.armor = m.ownP.armor; plus(me, Dev.extra(cr, 0)); plus(m, Dev.extra(cr, 1)); m.P.fragile = me.P.fragile;          /* même fragilité pour les deux voitures (C43) */
  },
  applyUpgrades(car) {         // la voiture du joueur = voiture de base + niveaux achetés au garage
    const cr = this.mode === 'career' ? this.career : null, U = cr ? this.profile.up : ZERO_UP, E = CFG.eco.up, B = CFG.carBase;       // hors carrière : aucune amélioration, aucune classe, réglages de base
    const KL = cr ? CAR_CLASSES[(CARMODEL[cr.car] || CAR_MODELS[0]).klass] || CAR_CLASSES[0] : CAR_CLASSES[0], dv = Meta.devBonus(cr), tb = Meta.teamBonus(cr);
    car.P = { vMax: (B.vMax + E.engine.vMax * U.engine + dv.vMax + tb * Meta.TBK.vMax) * KL.vMax, accel: (B.accel + E.engine.accel * U.engine + dv.accel) * KL.accel, grip: (B.grip + E.tires.grip * U.tires + dv.grip + tb * Meta.TBK.grip) * KL.grip, brake: (B.brake + E.tires.brake * U.tires + dv.brake) * KL.brake,
      wear: B.wear * (1 - E.tires.wear * U.tires - dv.wear) * KL.wear, armor: B.armor * (1 - E.body.armor * U.body - dv.armor) };
    car.P.draftK = 1; car.P.fuelK = 1; car.P.rainK = 0; car.P.restartK = 0; car.P.fragile = 1; car.P.heatAdd = 0;
    /* kilos de la carrosserie renforcée, de la classe et des branches : prévus pour une voiture de série (1,5 t), ramenés à la taille du
       véhicule (avant : +200 kg au niveau 5 sur un kart de 170 kg, plus du double, et un bélier dans les contacts) */
    const D0 = this.curDisc, rm = D0 && Real.on() && REAL[D0.id] ? clamp(REAL[D0.id].m / CFG.car.mass, 0.05, 4) : D0 && D0.k ? clamp(Math.max((VEH_DIM[D0.body] || [0, 0, 0])[2], CFG.car.mass + (D0.k.mass || 0)) / CFG.car.mass, 0.05, 2) : 1;
    car.mass = CFG.car.mass + (Career2.applyBranches(U, cr ? this.profile.br : ZERO_UP, car.P, CFG.car.mass + E.body.mass * U.body + KL.mass) - CFG.car.mass) * rm;
    /* C39 (v3) : plafond doux d'empilement. Améliorations + départements + écurie + branches ne s'additionnent
       plus sans limite : au-delà du seuil (vMax/adhérence/freinage +6 %, accélération +18 %), chaque point
       supplémentaire ne compte que pour 40 %. Ex. empilement maximal (branches comprises) : vMax +13,3 % → +8,9 %, accélération
       +56,7 % → +33,5 %, adhérence +12,1 % → +8,4 %. Usure et blindage ont un plancher à 45 % de la base. */
    if (cr) { const soft = (k, th) => { const base = B[k] * KL[k], f = car.P[k] / base - 1; if (f > th) car.P[k] = base * (1 + th + (f - th) * 0.4); };
      soft('vMax', 0.06); soft('accel', 0.18); soft('grip', 0.06); soft('brake', 0.06);
      car.P.wear = Math.max(0.45 * KL.wear, car.P.wear); car.P.armor = Math.max(0.45, car.P.armor); }
    if (cr) { Career2.applySkills(cr, car.P); car.P.fragile = (car.P.fragile || 1) * (dv.fragile || 1); } setVehDim(car, this.curDisc ? this.curDisc.body : 'stock'); if (car.lest) car.mass += car.lest * rm; car.inertia = carInertia(car);
    car.fx = Sport.of(this).fx; if (car === this.player) car.S = Sport.setup(this.playerSetup(), this.curDisc && this.curDisc.id);          // seulement les réglages que cette voiture possède (05z-sports.js)
    if (this.curDisc) applyDiscipline(car, this.curDisc);
    /* audit 8 (lot A2) : en carrière, la voiture de ton écurie, avec ses qualités et son défaut ; en course rapide avec des voitures
       différentes, la voiture standard, équilibrée (elle vaut la moyenne des concepts) */
    car.cpt = -1;
    const qt = cr || this.special ? -1 : this.quickTeam();
    if (cr && this.curDisc && cr.team != null) Concept.apply(car, Concept.forTeam(cr.dc ? cr.dc.team : cr.team, cr.seed), this.curDisc.id);
    else if (!cr && this.curDisc && this.cptSeed != null) Concept.apply(car, qt >= 0 ? Concept.forTeam(qt, 0) : -2, this.curDisc.id);          // lot G : la voiture de l'écurie choisie en course rapide
    if (this.curDisc) Fiche.apply(car, this, this.curDisc.id);          // le point fort et le point faible du modèle (05sx-fiche.js)
    if (typeof Inter !== 'undefined') Inter.apply(car, Inter.raceSpec(this));          // audit 8 (lot J) : génération de voitures (caractéristiques et silhouette)
    if (cr && car === this.player && Patron.on(cr)) this.bossCars();
    /* pas de second plafond ici : P contient déjà les facteurs de la catégorie, le comparer à la voiture de base bridait toute
       voiture rapide (Grand Prix en carrière : -11 % de vitesse de pointe, -21 % d'adhérence, et le coéquipier épargné) */
  },
  /* championnat, élimination, duels, en ligne : Save.quick.last est la course imposée ; on garde les réglages du joueur (_qBak) */
  persist() { const q = Save.quick.last; if (this._qBak) Save.quick.last = this._qBak; let ok; try { ok = Save.save(this.root); } finally { Save.quick.last = q; } if (!ok && Date.now() - (this._warnedAt || 0) > 300000) { this._warnedAt = Date.now(); this.toast(T('Sauvegarde indisponible : la progression ne sera pas conservée. Exporte ta partie depuis Réglages → Partie.'), 4200); } },
  spend(n) {                   // l'équipe avance l'argent : le solde ne descend jamais sous zéro (les défis sont gratuits)
    if (this.special || this.mode !== 'career') return 0;                   // course rapide : stands et réparations gratuits
    const paid = Math.min(this.profile.money, n); this.profile.money -= paid; this.raceSpent += paid; if (this.career && this.career.inRace) this.career.inRace.spent += paid; this.persist(); return paid;
  },
  cashPop(txt) {
    const e = $('cash'); e.textContent = txt; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); clearTimeout(this._ct); this._ct = setTimeout(() => e.classList.remove('on'), 1800); Sound.chime();
  },
  passBonus() { return this.mode === 'career' && Argent.pilot(this.career) ? 0 : CFG.eco.passBonus * Diff.pay; },          // prime d'un dépassement : division, niveau, manche et économie de la catégorie (Diff.pay)
  passPay() { return Math.round(Math.min(this.passes, CFG.eco.passCap) * this.passBonus()); },          // audit 8 (lot G) : le montant affiché en course est celui qui est payé (avant : sans Diff.pay à l'écran, et l'économie de la catégorie comptée deux fois au règlement)
  ecoK() { return this.mode === 'career' && this.career && !this.special ? ecoOf(this.career) : 1; },          // audit 8 (lot J) : la prime d'abandon suit l'économie de la catégorie (les autres gains la reçoivent par Diff.pay)
  completeObj(o) {
    if (o.done) return; o.done = true;
    this.toast(T('{b} : objectif atteint ! +{m}', { b: o.brand, m: fmtMoney(o.reward) }), 2600); Sound.chime();
  },
  /* un dépassement = une voiture qui passe de devant à derrière, sur la piste, à moins de 40 m, valide et pas déjà comptée depuis 20 s */
  detectPasses() {
    const p = this.player, R = this.race;
    if (p.out || p.finished || R.state !== 'green') { this.ahead = null; return; }
    const cur = new Set();
    for (const c of this.cars) if (c !== p && c.rank < p.rank) cur.add(c.id);
    if (this.ahead) for (const id of this.ahead) if (!cur.has(id)) {
      const o = this.cars[id];
      if (o && !o.gone && !o.out && !o.finished && !o.pit && !p.pit && Math.abs(o.dist - p.dist) < 40 && this.time - (this.passCool[id] || -99) > 20) {
        this.passCool[id] = this.time; this.passes++;
        if (this.profile.opt.msgs && this.passes <= CFG.eco.passCap && this.mode === 'career' && this.passBonus()) this.cashPop('+' + fmtMoney(Math.round(this.passBonus())) + ' ' + T('dépassement'));      // la prime de dépassement n'existe qu'en carrière
      }
    }
    this.ahead = cur;
  },
  trackObjectives(dt) {
    const p = this.player;
    if (this.race.state !== 'green' || p.out || p.finished) return;
    for (const o of this.sponsors) {
      if (o.done || o.kind !== 'live') continue;
      if (o.id === 'speed') { if (Math.hypot(p.vx, p.vz) >= o.target) this.completeObj(o); }
      else if (o.id === 'draft') { if (p.draft > 0.4) { o.prog += dt; if (o.prog >= o.target) this.completeObj(o); } }
      else if (o.id === 'pass') { o.prog = this.passes; if (o.prog >= o.target) this.completeObj(o); }
    }
  },
  onPlayerLap(idx, lapTime, rank) {     // passage de ligne du joueur
    if (this.race.rolling) return;          // R8 : pas de « tour » pendant le lancement (ancienne surcouche de 15n-race.js)
    for (const o of this.sponsors) {
      if (o.done || o.kind !== 'live') continue;
      if (o.id === 'lap' && lapTime < o.target) this.completeObj(o);
      else if (o.id === 'led' && rank === 1) this.completeObj(o);
    }
    /* R7 : anciennes surcouches de 15i-quick.js (record), 15w-modes3.js (fantôme reçu battu), 15x-editor.js (tour sur un circuit dessiné) */
    this._lapSaid = false;          // A38 : pas de record sur un tour annulé ; record ou défi annoncé : le message ordinaire du tour ne passe pas par-dessus
    if (idx >= 1 && !this.player._lapBadDone && Ghost.lap(this, lapTime)) { this.toast(T('Nouveau record : {t}', { t: fmtTime(lapTime) }) + ttSay(lapTime, Track.def, this.curDisc), 3000); Moments.record(this, lapTime); this._lapSaid = true; }
    if (idx >= 1 && Soiree.lap(this, lapTime)) this._lapSaid = true;          // record de la salle (15zzzk-soiree.js)
    if (this.defiLap(idx, lapTime)) this._lapSaid = true;          // fantôme d'un ami : écart avec son temps (15zzzg-defi.js)
    if (idx >= 1 && isFinite(lapTime) && Track.def && Track.def.user) this.m3Award('ed_lap');
  },
  endCheck(o) {
    const p = this.player, ok = !p.out && p.finished;
    switch (o.id) {
      case 'finish': return ok;
      case 'clean': return ok && p.dmg <= o.target;
      case 'top': return ok && p.finishPos <= o.target;
      case 'nostop': return ok && p.pitStops === 0;
      case 'podium': case 'win': return ok && p.finishPos <= o.target;
    }
    return false;
  },
  /* règlement de la course : gain de position + dépassements + contrats ; mise à jour des statistiques ; sauvegarde */
  settle() { const was = Progres.before(this); Humeur.save(this); if (this.dirtSettle() || this.duelEnd() || this.prefinalEnd() || this.heatEnd() || this.lcqEnd() || this.monsterHoldEnd() || this.freestyleEnd()) return;          /* volet B v6 : repêchage conduit, freestyle monster d'après-course */ this.champSnap(); this.settleRace(); this.aiAdapt(); Progres.settle(this, was); },          // puis le niveau de joueur et les étoiles (13t-niveau.js)          // R14 : fin d'une manche ou du repêchage de la soirée de terre (15zx-terre.js, ancienne surcouche)          // R8 : puis l'IA adaptative (15o-rules2.js, ancienne surcouche) ; R9 : classement du championnat relevé avant la manche
  settleRace() {
    if (this.report) return;
    if (this.special) { this.settleSpecial(); return; }
    if (this.mode !== 'career') { this.settleQuick(); return; }
    const p = this.player, E = CFG.eco, pr = this.profile, tour = this._tour, out = p.out && !tour; this._tour = null;          // tour : le tableau de drift est fini, avec son classement complet (15zze-weekend.js)
    const rank = tour ? tour.order.indexOf(0) + 1 : out ? 0 : (p.finishPos || p.rank), was = Compteurs.snap(this.career);          // les compteurs avant la course, pour l'écran d'arrivée
    if (was.trust != null) was.trust += this.orderLoss || 0;          // les consignes ignorées ont déjà coûté leur confiance pendant la course : l'écran d'arrivée les compte (avant : « +1, une course qui rassure » après avoir perdu douze points)
    const sc = this.payScale();                                   // longueur de course × difficulté
    /* la place compte telle quelle : sur un petit plateau, les absents sont des non qualifiés, classés derrière toi (avant : elle était étirée à 22
       voitures, et gagner une finale de rallycross à 6 ne payait que les deux tiers de la prime annoncée, un duel de drift le quart). L'histoire,
       dont les saisons ont leur propre nombre de pilotes, garde l'ancien calcul */
    const nF = this.cars.filter((c) => !c.absent).length, rq = Weekend.on(this.career) || nF < 2 || nF >= 22 ? rank : (rank - 0.5) * 22 / nF + 0.5;
    const ct = Argent.pilot(this.career);          // finitions, lot 4 : pilote sous contrat, une prime de résultat pour les dix premiers ; le salaire fait le reste
    const payPos = ct ? Argent.round(E.payTop * sc * (out ? 0 : Argent.bonusK(rq))) : Math.round((out ? E.dnfPay * this.ecoK() : (E.payBase + (E.payTop - E.payBase) * Math.pow(E.payDecay, rq - 1)) * sc) / 10) * 10;          // audit 8 (lot G) : sc contient déjà l'économie de la catégorie (Diff.pay) ; seule la prime d'abandon, fixe, la reçoit ici
    const passPay = this.passPay();
    let sponsorPay = 0;
    for (const o of this.sponsors) { if (o.kind === 'end' && this.endCheck(o)) o.done = true; } { const done = this.sponsors.filter((o) => o.done).sort((a, b) => b.tier - a.tier || b.reward - a.reward); done.forEach((o, i) => { o.paid = i === 0; }); sponsorPay = done.length ? done[0].reward : 0; }          /* seul l'objectif le plus haut validé paie (N-C16) */
    let rivalPay = 0, cs = null;
    if (this.mode === 'career') {                                // points, classement, rival, adaptation du niveau, fin de saison éventuelle
      const cr = this.career, v = this.venue, CC = CFG.career; cr.inRace = null;          // la manche est jouée : plus rien à rendre
      this.updateRanking();
      const dnqIds = Weekend.on(cr) ? (Weekend.state(cr).dnq || []) : [], lone = (id) => { const c = this.cars[id], in1 = !c.absent; return { id, out: false, dnq: dnqIds.includes(id) || (!in1 && !tour), bestLap: in1 ? c.bestLap : NaN }; };          // un pilote qui n'était pas en piste : non qualifié, ou battu plus tôt dans le tableau de drift
      const core = tour ? tour.order.map(lone) : this.order.filter((c) => cr.table[c.id]).concat(Weekend.on(cr) ? ((Weekend.state(cr).dnq || []).filter((id) => this.cars[id].absent).concat(Weekend.qualify(cr).filter((id) => this.cars[id].absent && !(Weekend.state(cr).dnq || []).includes(id)))).map(lone) : []),          /* volet B v6 : DNQ du repêchage derrière les finalistes, dans l'ordre du repêchage */ placeOf = (id) => core.findIndex((c) => c.id === id) + 1, wkOn = Weekend.on(cr), kind = wkOn && this.wkRun && this.wkRun.k === 'sprint' ? 'sprint' : 'race', wkI = this.wkRun ? this.wkRun.i : -1;
      if (dnqIds.length && !tour) { const dnqCore = dnqIds.map((id) => core.find((c) => c.id === id) || lone(id)); dnqCore.forEach((c) => { c.dnq = true; }); const rest = core.filter((c) => !dnqIds.includes(c.id)); core.splice(0, core.length, ...rest.filter((c) => !this.cars[c.id].absent), ...dnqCore, ...rest.filter((c) => this.cars[c.id].absent)); }          // finalistes, puis DNQ du repêchage (ils ont couru les manches), puis les non-engagés du week-end
      if (wkOn) Weekend.beforeRecord(this, cr, kind);          // R4 : moteur cassé → pénalité de grille à la manche suivante
      cs = Career.record(cr, core, v, kind);
      cs.dnq = dnqIds.length || core.filter((c) => c.dnq).length; cs.matePlace = placeOf(Meta.mateOf(cr));
      if (wkOn) Weekend.afterRecord(this, cr, cs, kind, wkI);          // sprint fait ; séances d'après la course (freestyle)
      if (kind === 'race') cs.pil = Pilote.afterRace(cr, core, cs.rank, out);          // R5 : duel avec le coéquipier, reconnaissance des écuries
      { const sp = this.race.stagePts || {}; for (const id in sp) if (cr.table[id]) cr.table[id].p += sp[id]; cs.stagePts = sp[0] || 0; }
      if (!cr.owner) {          // audit 8 (lot A3) : duel avec ton coéquipier (cette course et la saison), place de ton écurie chez les constructeurs
        const mc = this.cars[Meta.mateOf(cr)], h = Pilote.on(cr) ? Pilote.h2hOf(cr) : null;
        if (mc && kind === 'race') cs.duel = { n: mc.name, a: out ? 0 : cs.rank, b: !mc.absent && !tour ? (mc.out || mc.dsq ? 0 : mc.finishPos || mc.rank) : placeOf(mc.id), r: h ? h.r.slice() : null, q: h ? h.q.slice() : null };
        cs.ctr = Meta.teamStandings(cr).findIndex((r) => r.t === Meta.ptOf(cr)) + 1;
      }
      if (!out && (!cs.rivalRank || cs.rank < cs.rivalRank)) rivalPay = Argent.rivalPay(cr, v);
      cs.beat = rivalPay > 0; cs.venue = v.name; Career.coach(cr, cs.rank);
      cs.meta = Meta.recordRace(cr, core, v, cs.rank, out, cs.beat, kind === 'sprint');                  // salaire, personnel, record du circuit, statistiques
      { const gr = Recit.act1(cr) ? 0 : Meta.grudgeRival(cr); if (gr) { cr.rival = gr; cs.grudge = gr; } }       // un pilote que tu as beaucoup percuté devient ton rival (pas pendant le karting du récit : le rival, c'est Téo)
      cs.rival = this.cars[cr.rival].name;
      { const ai = this.cars.filter((x) => x.id !== 0 && !x.absent); cs.aiLog = { out: ai.filter((x) => x.out || x.dsq).length, strat: ai.reduce((o, x) => { const s = x.ai && x.ai.strat; if (s) o[s] = (o[s] || 0) + 1; return o; }, {}) }; }          /* C44 v3 : journal d'après-course des adversaires */
      if (kind === 'race') cs.rc = Recit.afterRace(cr, cs, { night: v.sky === 'night' || this.raceSky() === 'night', pact: this._hPact });          // R6 : récit de carrière (manches de l'histoire, pacte, jalons)
      this._hPact = null;
      { const R2 = this.race, x = Career2.afterRace(cr, { rank: cs.rank, out, passes: this.passes, laps: Math.min(p.lapNo, R2.laps), finished: !out, restarts: R2.restarts || 0, wet: this.maxWet || 0, dmg: p.dmg, sim: !!Phys.fuel, flip: !!p.roof, rivalAhead: cs.rivalAhead, rivalName: cs.rival });
        cs.merch = x.merch; cs.xp = x.xp; cs.spon = kind === 'sprint' && ct ? 0 : cr.contract && cr.contract.per || 0; cs.mate = Patron.on(cr) ? 0 : Career2.mateSalary(cr); cs.chase = Career2.maybeChase(cr);
        this._iv = { rank: cs.rank, out, rivalName: cs.rival, rivalClose: !!(cs.rivalRank && cs.rank && Math.abs(cs.rivalRank - cs.rank) <= 2 && cr.heat >= 1) }; }
      if (Recit.act1(cr)) this._iv = null;          // R6 : pas de conférence de presse à 12 ans
      cr.last = { rank: cs.rank, pts: cs.pts, venue: v.name };
    }
    if (cs && Patron.on(this.career)) {          // audit 8 (lot G) : la caisse de l'écurie du pilote-patron (deuxième voiture, partenaires, salaires)
      const cr = this.career, mc = this.cars[Meta.mateOf(cr)], mr = !mc ? null : mc.absent || tour ? { out: false, rank: cs.matePlace } : { out: !!(mc.out || mc.dsq), rank: mc.finishPos || mc.rank };          // non qualifié ou battu dans le tableau : sa place à l'épreuve
      cs.boss = Patron.race(cr, { rank: cs.rank, out, mate: mr, u: Patron.share(this) });
      cs.bossMate = mr; cs.bossIn = cs.boss.sum - cs.boss.wage - cs.boss.prim;
    }
    const extra = (cs && cs.bossIn || 0) + (cs ? (cs.merch || 0) + (cs.spon || 0) - (cs.mate || 0) : 0);
    const total = payPos + passPay + sponsorPay + rivalPay + extra + (cs && cs.freePay || 0);          // volet B v6 : prime du freestyle conduit (podium des juges)
    pr.money += total; pr.raceNo++;
    if (cs && typeof Inter !== 'undefined') { const cr = this.career; Inter.book(cr, 'race', payPos + passPay + rivalPay); Inter.book(cr, 'spon', sponsorPay + (cs.spon || 0)); Inter.book(cr, 'merch', cs.merch || 0); Inter.book(cr, 'costs', (cs.mate || 0) + (this.raceSpent || 0)); }          // audit 8 (lot J) : comptes de la saison
    if (cs) {                                                                  // dépenses de la course : inscription, pneus, pièces, réparations ; sans argent, on revend des pièces
      const cr = this.career, k = CatCareer.costs(cr, { laps: Math.min(p.lapNo, this.race.laps), dmg: p.dmg, sim: !!Phys.fuel, mate: cs.bossMate || null, u: cs.boss ? Patron.share(this) : 1 });
      cs.costs = k; cs.costTotal = k.entry + k.tyres + k.parts + k.repair; pr.money -= cs.costTotal; if (typeof Inter !== 'undefined') Inter.book(cr, 'costs', cs.costTotal);
      cs.sold = CatCareer.cover(cr); cs.debt = cr.debt || 0; if (cs.sold.length) this.applyUpgrades(this.player);
      CatCareer.afterRace(this.root.meta, cr, rank, out, Track.id);
    }
    if (cs) { const now = Compteurs.snap(this.career); cs.cnt = { key: Compteurs.trustKey(this.career), m0: was.money, m1: now.money, t0: was.trust, t1: now.trust, p0: was.pieces, p1: now.pieces, pts: this.career.table[0].p }; }
    const news = cs && !cs.sprint ? Journal.race(this, cs) : null;          // la course dans le journal (15zzzf-journal.js), avant la remise à zéro du classement
    if (cs && cs.done) { cs.summary = Career.endSeason(this.career); Journal.season(this.career, cs.summary); const c2 = this.career; c2.ageCarry = (c2.ageCarry || 0) + Career.races(c2) / Math.max(5, CatCareer.baseRaces ? CatCareer.baseRaces(c2) : Career.races(c2)); while (c2.ageCarry >= 1) { c2.age++; c2.ageCarry--; }          /* vieillissement proportionnel à la longueur de saison (C4) */ c2.chase = []; Career2.sponsorOffers(c2); if (c2.owner) { c2.offers = []; c2.ownTr = clamp(c2.ownTr + 0.02 * (c2.staff.eng + c2.staff.tech) + 0.003 * Math.min(6, Dev.made(c2)), 0.3, 0.95); } CatCareer.afterSeason(this.root.meta, c2, cs.summary); }       // prime de saison, contrat, montée / descente (le résumé reste affiché jusqu'au clic)
    const st = pr.stats; st.races++; st.earned += total; st.passes += this.passes;
    if (out) st.dnf++; else { if (rank === 1) st.wins++; if (isPod(rank)) st.podiums++; }
    if (isFinite(p.bestLap) && (!st.bestLap || p.bestLap < st.bestLap)) st.bestLap = Math.round(p.bestLap * 100) / 100;
    this.checkTrophies(cs, rank, out, p); if (rank === 1 && !out) this.ouvreMiroir();
    this.persist();
    this.report = { career: cs, journal: news, tour: tour ? { r: tour.r, foe: this.cars[tour.foe].name, won: tour.won } : null, rivalPay, rank, out, retired: p.retired, payPos, passes: this.passes, passPay, sponsors: this.sponsors.map((o) => ({ brand: o.brand, text: o.text, reward: o.reward, done: o.done })), sponsorPay, total, spent: this.raceSpent, money: pr.money };
    this.careerAfter();
  },
  /* R5 : anciennes surcouches de 15j-career3.js (catégories débloquées) et 15k-careerlife.js (catégories courues, objectifs de carrière) */
  careerAfter() {
    const cr = this.career, J0 = Dev.on(cr) ? Dev.jobs(cr).map((p) => p.d) : [], cs = this.report && this.report.career; Career4.manage(cr);
    if (cs && Dev.on(cr)) cs.auto = Dev.jobs(cr).filter((p) => !J0.includes(p.d)).map((p) => ({ n: Dev.nameOf(cr, p.d), d: Temps.endOf(cr, p) }));          // ce que l'équipe a commandé toute seule avec les gains, dit sur l'écran d'arrivée
    for (const id of CatCareer.checkUnlocks(this.root.meta)) {             // une catégorie s'ouvre (pour toutes les carrières)
      const k = CAT[id]; this.toast(T('Catégorie débloquée : {k}', { k: T(k.name) }), 3200);
      Career2.mail(cr, 'OVALIA', 'Catégorie débloquée', '{k} est ouverte : tu peux y lancer une nouvelle carrière.', { k: T(k.name) });
    }
    if (!cr.catsRun.includes(cr.cat)) cr.catsRun.push(cr.cat);
    for (const g of CareerLife.goals(cr)) { this.toast(T('Objectif atteint : {g}', { g: T(g.text) }), 3000); Career2.mail(cr, 'OVALIA', 'Objectif atteint', '{g} : +{n} fans.', { g: T(g.text), n: fmtInt(CareerLife.goalFans(cr, g)) }); }
    this.persist();
  },

  /* trophées : compteurs puis conditions ; chaque nouveau trophée est annoncé */
  checkTrophies(cs, rank, out, p) {
    const meta = this.root.meta, career = this.mode === 'career', cr = this.career, rep = { rank, out, passes: this.passes, career: cs, assisted: (typeof CatchUp !== 'undefined' && CatchUp.peak > 0.004) || (this.flashbacks || 0) >= 3 || (!career && ((this.profile.opt.assist >= 2 && this.profile.opt.brakeA >= 2) || (typeof Save !== 'undefined' && Save.quick.last && Save.quick.last.skill < 25))) };          /* C45 : même définition que settleQuick, trophées et compteurs alignés */
    Ach.count(meta, rep, p);
    const x = { rep, dmg: p.dmg, start: this.startRank || 99, wet: this.maxWet || 0, sky: this.venue ? this.venue.sky : 'day', sim: !!Phys.sim, promoLevel: career ? cr.div : 0,
      champion: !!(cs && cs.summary && cs.summary.rank === 1), seasonsDone: career ? cr.hist.length : 0, teamChange: false, maxed: Meta.upgradesMaxed(this.profile.up, career ? cr : null), gold: false };
    for (const a of Ach.check(meta, x)) { this.toast(T('Trophée : {n}', { n: T(a.name) }), 3600); Sound.chime(); }
  },
  /* ---------- menus : titre, réglages, calibrage, aide, pause ---------- */
  overlayOpen() { return this.avantOpen || this.panelOpen || this.storyOpen || this.setupOpen || this.titleOpen || this.settingsOpen || this.howOpen || this.hubOpen || this.newcOpen || this.seasonOpen || this.calibOpen || this.careersOpen || this.quickOpen; },
  syncMenu() { document.body.classList.toggle('inmenu', this.titleOpen || this.hubOpen || this.newcOpen || this.seasonOpen || this.careersOpen || this.quickOpen); },
  /* changement de langue : on redessine ce qui est ouvert */
  relang() {
    if (this.titleOpen) this.showTitleInfo();
    if (this.settingsOpen) this.renderSettings(); if (this.calibOpen) this.renderCalib(); if (this.careersOpen) this.renderCareers(); if (this.quickOpen) this.renderQuick();
    if (this.hubOpen) this.renderHub(); if (this.newcOpen) this.renderNewc(); if (this.seasonOpen) this.showSeason();
    if (this.paused) PauseMenu.render(); if (this.howOpen) this.renderHow();
    try { translateDom(document.body); } catch (e) {}
  },
  showTitle() {
    this.titleOpen = true; this.syncMenu(); this.showTitleInfo(); this.menuBar('title', 'tHome'); $('title').classList.add('on');
    if ((!this.root.meta.tuto || (this.root.meta.tuto === 2 && this.root.meta.cnt.races > 0)) && !this._tutoAsked && !/[?&]menu=0/.test(location.search)) { this._tutoAsked = true; this.askTuto(); }      // B4 : premier lancement, puis une reproposition après la première course si « plus tard »
  },
  askTuto() {
    const again = this.root.meta.tuto === 2;          // B4 : déjà reporté une fois
    $('stTitle').textContent = T('BIENVENUE');
    $('stText').textContent = T(again ? 'Tu as fait ta première course : un tutoriel de 2 minutes pour les bases ? Il reste aussi dans Réglages, Partie.' : 'Crée ton pilote et ton écurie, puis fais quelques tours en kart pour apprendre à conduire. Tu peux aussi passer : tout est déjà ouvert en course rapide.');
    $('stBtns').innerHTML = '<div class="btn" data-ch="' + (again ? 'go' : 'new') + '" role="button">' + T(again ? 'TUTORIEL' : 'CRÉER MON PILOTE') + '</div>' + (again ? '' : '<div class="btn alt" data-ch="go" role="button">' + T('JUSTE APPRENDRE') + '</div>') + '<div class="btn alt" data-ch="no" role="button">' + T(again ? 'NON MERCI' : 'PASSER') + '</div>';
    $('stBtns').onpointerdown = (e) => { const c = e.target.closest ? e.target.closest('[data-ch]') : null; if (!c) return; e.preventDefault(); $('story').classList.remove('on'); this.storyOpen = false; if (c.dataset.ch === 'go') Tuto.start(this); else if (c.dataset.ch === 'new') { this.root.meta.tuto = 2; this.persist(); this._debut = true; this.careerAct('new'); } else { this.root.meta.tuto = again ? 1 : 2; this.persist(); if (!again) this.toast(T('Tutoriel reporté : on te le reproposera après ta première course (ou Réglages, Partie).'), 3600); } };
    this.storyOpen = true; $('story').classList.add('on');
  },
  hideTitle() { this.titleOpen = false; $('title').classList.remove('on'); this.syncMenu(); },
  optRows(groups) {
    const o = this.profile.opt, touch = Input.state.touch, career = this.mode === 'career'; let h = '';
    // groupe et ordre : la liste de chaque groupe (SET_REGROUP, 15h-menus.js) fait foi, même pour les réglages ajoutés plus tard par d'autres fichiers
    // (avant : « Station de radio » tombait dans Graphismes et « Effets de vitesse » passait avant la qualité)
    const RG = typeof SET_REGROUP !== 'undefined' ? SET_REGROUP : {}, gOf = (S) => { for (const g in RG) if (RG[g].includes(S.key)) return g; return S.g; };
    const rank = (S) => { const l = RG[gOf(S)], i = l ? l.indexOf(S.key) : -1; return i < 0 ? 999 : i; };
    const list = SETTINGS.map((S, i) => [S, i]).sort((x, y) => rank(x[0]) - rank(y[0]) || x[1] - y[1]).map((x) => x[0]);
    for (const S of list) {
      if (!groups.includes(gOf(S))) continue;
      const why = (!this.titleOpen && S.only === 'quick' && career) ? T('Se règle en course rapide') : (!this.titleOpen && S.only === 'career' && !career) ? T('Se règle en carrière') : (S.only === 'touch' && !touch) ? T('Sur écran tactile uniquement') : (S.only === 'pad' && !Input.state.pad) ? T('Branche une manette ou un volant pour régler') : (S.only === 'mouse' && typeof MouseWheel !== 'undefined' && !MouseWheel.fine()) ? T('Avec une souris précise uniquement') : (S.only === 'ffb' && !Volant.pret) ? T('Branche un volant à retour de force pour régler') : (S.only === 'motion' && !Input.tiltOk()) ? T('Inclinaison non disponible sur cet appareil') : (S.only === 'post' && Gfx.conf(o).look < 3) ? T('Calculé en Hyper et Hyper Max uniquement') : (S.dep && !S.dep(o)) ? T('Indisponible avec les réglages actuels') : '';
      if (why) { h += '<div class="srow off" aria-disabled="true"><div class="sl"><b>' + T(S.label) + '</b><small>' + why + '</small></div><div class="chips"><div class="chip off" aria-disabled="true">' + T(S.opts[o[S.key]] || S.opts[0] || '') + '</div></div></div>'; continue; }
      h += '<div class="srow"><div class="sl"><b>' + T(S.label) + (S.type === 'range' ? ' : <span class="srv">' + o[S.key] + (S.unit || '') + '</span>' : '') + '</b>' + (S.hint ? '<small>' + T(S.hint) + '</small>' : '') + '</div><div class="chips">';
      if (S.type === 'range') { h += '<input type="range" class="srange" min="0" max="100" step="1" value="' + o[S.key] + '" data-k="' + S.key + '" aria-label="' + T(S.label) + '">'; S.opts.forEach((p) => { h += '<div class="chip' + (o[S.key] === p[0] ? ' on' : '') + '" data-k="' + S.key + '" data-v="' + p[0] + '" role="button">' + T(p[1]) + '</div>'; }); }
      else S.opts.forEach((t, i) => { if (S.maxFn && i > S.maxFn()) return; h += '<div class="chip' + (o[S.key] === i ? ' on' : '') + '" data-k="' + S.key + '" data-v="' + i + '" role="button">' + T(t) + '</div>'; });
      h += '</div></div>';
    }
    return h;
  },
  setOpt(k, v) {
    if (!(k in Save.OPT_MAX)) return;
    v = clamp(Math.round(v), 0, Save.OPT_MAX[k]);
    if (!Save.setUser(this.profile !== this.root ? this.profile : null, k, v)) this.profile.opt[k] = v;          // aides et règles : là où le mode les relit, et gardées (12-save.js)
    this.applyOptions(); Sound.setVolume(volOf(this.profile.opt.vol, 60)); this.persist();
    if (this.settingsOpen) this.renderSettings(); if (this.calibOpen) this.renderCalib();
  },
  closeSettings() { this.settingsOpen = false; $('settings').classList.remove('on'); if (this.barBack) { this.menuBar(...this.barBack); this.barBack = null; } },
  showHow() { this.howOpen = true; this.howTab = 0; this.renderHow(); $('howto').classList.add('on'); },
  /* « Comment jouer » : cinq pages courtes ; les commandes sont celles de l'appareil utilisé, avec les touches choisies par le joueur
     (avant : clavier, tactile et manette mélangés, à côté de neuf paragraphes) */
  renderHow() {
    const kv = (a, b) => (b ? '<div class="kv"><b>' + T(a) + '</b><span>' + escH(b) + '</span></div>' : ''), S = Input.state, k = (...a) => a.map(keyTxt).filter(Boolean).join('  ');
    const cmd = S.pad ? kv('Direction', T('stick gauche ou volant')) + kv('Accélérer et freiner', T('gâchettes RT · LT ou pédales')) + kv('Frein à main (drift)', T('bouton B')) + kv('DRS / mode attaque / push-to-pass', T('bouton X')) + kv('Menu rapide (arrêt, moteur, pneus)', T('croix')) + kv('Pause', 'Start')
      : S.touch ? kv('Direction', T('à gauche : volant, flèches, glissière ou inclinaison, au choix dans Réglages')) + kv('Accélérer et freiner', T('les deux pédales à droite')) + kv('Pause, caméra, flashback, menu rapide', T('les boutons ronds en haut'))
        : kv('Accélérer et freiner', k('gas', 'brake')) + kv('Tourner', k('left', 'right')) + kv('Frein à main (drift)', k('hand')) + kv('Menu rapide (arrêt, moteur, pneus)', k('mUp', 'mDown', 'mLeft', 'mRight')) + kv('Page arrêt, limiteur', k('pit')) + kv('DRS / mode attaque / push-to-pass', k('boost')) +
          kv('Caméra', k('cam')) + kv('Regarder derrière', k('look')) + kv('Rétroviseur', k('mirror')) + kv('Flashback', k('flash')) + kv('Signaler un bug / pénalité injuste', k('report')) + kv('Klaxon', k('horn')) + kv('Replacer la voiture', k('reset')) + kv('Pause', k('pause') + '  ' + T('Échap'));
    const P = (l) => l.map((x) => '<p>' + T(x) + '</p>').join('');
    const TABS = [['Commandes', cmd + '<div class="note">' + T('Tout se change dans Réglages, Commandes.') + '</div>'],
      ['Conduire', P(['<b>Freine avant le virage</b>, tourne, puis remets les gaz en sortie. « Conseils de pilotage » affiche LÂCHE et FREINE au bon moment.', '<b>Sillage</b> : juste derrière une voiture, tu vas plus vite en ligne droite, mais tu perds de l\'appui en virage.', '<b>Trop difficile ?</b> Réglages, Pilotage : aides à la direction, au freinage, trajectoire au sol.'])],
      ['Pneus et stands', P(['<b>Pneus</b> : ils s\'usent surtout en virage et perdent de l\'adhérence.', '<b>Arrêt</b> : pneus neufs et réparations. Il se prépare et se demande en course, dans le menu rapide.', '<b>Pluie</b> : passe aux pneus pluie quand la piste est mouillée ; sur le sec, ils sont bien moins bons.', '<b>Dégâts</b> : la voiture va moins vite et tire d\'un côté. À 100 %, elle abandonne.'])],
      ['Drapeaux', P(['<b>Jaune</b> : accident devant. Ralentis, interdit de doubler.', '<b>Bleu</b> : une voiture qui te prend un tour arrive. Laisse-la passer.', '<b>Rouge</b> : course arrêtée, puis nouveau départ.', '<b>Noir</b> : trop de fautes, disqualifié.'])],
      ['Glossaire', [['Gomme', 'Le type de pneu : tendre (rapide, s\'use vite), moyenne, dure, pluie.'], ['Relais', 'La partie de course entre deux arrêts aux stands.'], ['Stand / box', 'L\'emplacement où l\'équipe change tes pneus ; le limiteur bride la vitesse dans la voie des stands.'], ['Drapeau jaune', 'Accident devant : ralentis, interdit de doubler.'], ['Écart / intervalle', 'Écart : retard sur le leader. Intervalle : retard sur la voiture juste devant.'], ['Manche', 'Une course d\'un championnat ou d\'une coupe.'], ['Grille', 'L\'ordre de départ, décidé par les qualifications.'], ['Flashback', 'Revenir quelques secondes en arrière et repartir de là, en nombre limité par course.'], ['DRS', 'Aileron arrière qui s\'ouvre en ligne droite quand tu es proche de la voiture devant : plus de vitesse de pointe.'], ['Rattrapage', 'Aide optionnelle : loin derrière, ta voiture gagne un peu de vitesse.'], ['Cushion (terre)', 'Sur un ovale de terre, la terre repoussée forme une bande meuble en haut du virage : elle accroche plus (on s\'appuie dessus) mais traîne un peu, et passer par-dessus fait perdre l\'appui. Le bas du virage, poli, glisse davantage en fin de course.'], ['Neutralisation contrôlée', 'Fin de manche en stock-car et camions : ordre gelé au drapeau, file derrière la voiture de sécurité, stands fermés puis ouverts (tour du leader, puis tout le monde), relance dans l\'ordre gelé. Ceux qui s\'arrêtent repartent derrière ceux restés en piste.'], ['Train option', 'En stock-car et camions, ton allocation contient des trains prime et 1 ou 2 trains option, plus tendres : plus d\'adhérence, usure plus rapide. À toi de choisir quand les monter.']].map(([a, b]) => kv(a, T(b))).join('')],
      ['En ligne et tes données', P(['<b>Sans compte</b> : ta partie reste dans ton navigateur. <b>Avec un compte</b> : pseudo, amis, présence, temps et (si l\'envoi automatique est activé) ta partie sont gardés sur le serveur du jeu. Détail : Mon compte → Vie privée.',
        '<b>En course en ligne</b>, les autres joueurs du salon voient ton pseudo, tes messages et ton adresse IP. Ne partage jamais d\'informations personnelles. Salons publics : messages tout faits ; salon avec code : texte libre, quiconque a le code ou le lien peut entrer.',
        '<b>Quelqu\'un te gêne ?</b> Dans le salon : Bloquer (ses messages et invitations sont masqués), ⚑ pour signaler un message, et tu peux masquer toute la discussion. Mode invisible : Mon compte.',
        '<b>Ta partie</b> : exporte-la dans Réglages → Partie pour garder une copie (le compte et les replays ne sont pas dedans). Tout effacer sur cet appareil ne supprime pas ton compte en ligne.',
        '<b>Éditeur</b> : tes circuits se partagent par code ou par lien (Éditeur → Fichiers) ; l\'hôte d\'un salon peut proposer les siens, définition envoyée aux invités. <b>Supprimer ton compte</b> : Mon compte, mot de passe demandé ; les données locales s\'effacent dans Réglages → Partie.'])]];
    $('howTabs').innerHTML = TABS.map(([n], i) => '<div class="chip' + (i === this.howTab ? ' on' : '') + '" data-hw="' + i + '" role="button">' + T(n) + '</div>').join('');
    $('howL').innerHTML = TABS[this.howTab][1];
  },
  closeHow() { this.howOpen = false; $('howto').classList.remove('on'); },
  /* calibrage : les commandes tactiles restent visibles au-dessus du panneau ; la barre montre ce que le jeu reçoit réellement */
  renderCalib() {
    const touch = Input.state.touch, pad = Input.state.pad, keyLab = Input.label;
    const NAMES = { left: 'Gauche', right: 'Droite', gas: 'Gaz', brake: 'Frein / marche arrière', hand: 'Frein à main (drift)', pit: 'Menu rapide · limiteur', cam: 'Caméra', look: 'Regarder derrière', reset: 'Replacer la voiture', pause: 'Pause', mirror: 'Rétroviseur', gearUp: 'Monter un rapport', gearDown: 'Descendre un rapport', flash: 'Flashback', boost: 'DRS / mode attaque / push-to-pass', report: 'Signaler un bug / pénalité injuste', horn: 'Klaxon', mUp: 'Menu rapide : haut', mDown: 'Menu rapide : bas', mLeft: 'Menu rapide : gauche', mRight: 'Menu rapide : droite', mOk: 'Menu rapide : valider' };
    let h = this.optRows(['ctrl']);
    if (!touch) {
      h += '<h3 class="sech">' + T('TOUCHES DU CLAVIER') + '</h3>';
      const fl = Save.keys.gas === 'ArrowUp' && Save.keys.left === 'ArrowLeft';
      h += '<div class="srow"><div class="sl"><b>' + T('Conduire avec') + '</b><small>' + T(fl ? 'Le menu rapide se commande avec {k}' : 'Les flèches commandent le menu rapide', { k: ['mUp', 'mDown', 'mLeft', 'mRight'].map(Input.keyLabel).join(' ') }) + '</small></div><div class="chips"><div class="chip' + (fl ? '' : ' on') + '" data-act="drive:0" role="button">' + ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(keyLab).join(' ') + '</div><div class="chip' + (fl ? ' on' : '') + '" data-act="drive:1" role="button">← ↑ ↓ →</div></div></div>';
      for (const a of Save.KEY_ACTIONS) h += '<div class="srow"><div class="sl"><b>' + T(NAMES[a]) + '</b></div><div class="chips"><div class="chip" data-act="key:' + a + '" role="button">' + Input.keyLabel(a) + '</div>' + (Save.keys[a] ? '<div class="chip" data-act="keyreset:' + a + '" role="button">↺</div>' : '') + '</div></div>';
    }
    if (pad) {
      const m = Input.padMap, avant = Volant.branche ? h : ''; if (avant) h = '';          // un volant : sa partie passe avant les touches du clavier
      h += '<h3 class="sech">' + T('MANETTE / VOLANT') + ' · ' + String(Input.state.padName).slice(0, 26) + '</h3>';
      h += '<div class="srow"><div class="sl"><b>' + T('Apprendre un volant de jeu') + '</b><small>' + T('Si ton volant n\'est pas reconnu : choisis un axe, puis bouge-le à fond') + '</small></div><div class="chips">' +
        ['steer', 'gas', 'brake'].map((w) => '<div class="chip' + (m[w] ? ' on' : '') + '" data-act="learn:' + w + '" role="button">' + T({ steer: 'Direction', gas: 'Gaz', brake: 'Frein' }[w]) + '</div>').join('') + '<div class="chip" data-act="padreset" role="button">↺</div></div></div>';
      h += '<h3 class="sech">' + T('BOUTONS DE LA MANETTE') + '</h3>';          // B69 : remapping des boutons, comme les touches
      const PN = { padY: 'Menu rapide · limiteur', pause: 'Pause', mirror: 'Rétroviseur', gearUp: 'Monter un rapport', gearDown: 'Descendre un rapport', boost: 'DRS / mode attaque / push-to-pass', report: 'Signaler un bug / pénalité injuste' };
      for (const a of Object.keys(PN)) h += '<div class="srow"><div class="sl"><b>' + T(PN[a]) + '</b></div><div class="chips"><div class="chip" data-act="padbtn:' + a + '" role="button">' + Input.btnOf(a) < 0 ? T('Aucun · menu pause') : T('Bouton {n}', { n: Input.btnOf(a) }) + '</div>' + (Save.pad.btns && Save.pad.btns[a] != null ? '<div class="chip" data-act="padbtnreset:' + a + '" role="button">↺</div>' : '') + '</div></div>';
      h += Volant.lignes(this) + avant;
    }
    if (touch) h += '<div class="note">' + T('Inclinaison : sur iPhone, Safari redemande l\'autorisation du capteur de mouvement à chaque ouverture du jeu ; si elle est refusée, le volant tactile reste affiché. Ferme puis rouvre le jeu pour la redemander.') + '</div>';
    if (Input.state.tilt === 'ok') h += '<div class="srow"><div class="sl"><b>' + T('Recentrer l\'inclinaison') + '</b><small>' + T('Tiens le téléphone comme en course, puis touche « Recentrer »') + '</small></div><div class="chips"><div class="chip" data-act="recenter" role="button">' + T('Recentrer') + '</div></div></div>';
    $('calRows').innerHTML = h;
    $('calHint').textContent = pad && Volant.branche ? T('Volant détecté : tourne-le, appuie sur les pédales. La barre montre ce que le jeu reçoit.') : pad ? T('Manette détectée : bouge le stick, appuie sur les gâchettes. La barre montre ce que le jeu reçoit.') : Input.state.tilt === 'ok' ? T('Tourne le téléphone comme un volant : la barre doit suivre. Règle ensuite l\'amplitude.') : touch ? T('Touche le volant (ou les flèches), GAZ et FREIN : la barre et les voyants doivent réagir. Règle ensuite la sensibilité et la taille.') : T('Appuie sur {k} : la barre doit suivre ta direction. Règle ensuite la sensibilité et le clavier.', { k: ['left', 'right', 'gas', 'brake'].map(Input.keyLabel).join(' ') });
  },
  calAct(a) {
    const [kind, arg] = a.split(':');
    if (kind === 'key') {
      const chip = $('calRows').querySelector('[data-act="' + a + '"]'); if (chip) chip.textContent = T('Appuie sur une touche… (Échap : annuler)');
      Input.learnKey((code) => {
        if (code) {          // touche déjà prise : les deux actions échangent leurs touches ; celles du menu rapide en trouvent une autre toutes seules (Input : ALT)
          const o = Input.actionOf(code), was = Input.keyName(arg);
          if (o && o !== arg) { if (/^m[A-Z]/.test(o) && !Save.keys[o]) ; else { Save.keys[o] = was; this.toast(T('Touches échangées'), 1400); } }
          Save.keys[arg] = code; Save.writeBox(); Input.setKeys(Save.keys);
        }
        this.renderCalib();
      });
    } else if (kind === 'drive') {          // ZQSD ou les flèches, d'un appui
      for (const [a, c] of [['left', 'ArrowLeft'], ['right', 'ArrowRight'], ['gas', 'ArrowUp'], ['brake', 'ArrowDown']]) { if (+arg) Save.keys[a] = c; else delete Save.keys[a]; }
      Save.writeBox(); Input.setKeys(Save.keys); this.renderCalib();
    } else if (kind === 'keyreset') { delete Save.keys[arg]; Save.writeBox(); Input.setKeys(Save.keys); this.renderCalib(); }
    else if (kind === 'learn') {
      const chip = $('calRows').querySelector('[data-act="' + a + '"]'); if (chip) chip.textContent = arg === 'steer' ? T('Tourne le volant à fond…') : T('Appuie à fond sur la pédale…');
      Input.learnAxis(arg, () => { for (const k of ['steer', 'gas', 'brake']) { if (Input.padMap[k]) Save.pad[k] = JSON.parse(JSON.stringify(Input.padMap[k])); } Save.writeBox(); this.renderCalib(); });
    } else if (kind === 'padbtn') {
      const chip = $('calRows').querySelector('[data-act="' + a + '"]'); if (chip) chip.textContent = T('Appuie sur un bouton de la manette…');
      Input.learnBtn((i) => { Save.pad.btns = Save.pad.btns || {}; Save.pad.btns[arg] = i; Input.padMap.btns = Save.pad.btns; Save.writeBox(); this.toast(T('Bouton {n} enregistré', { n: i }), 1400); this.renderCalib(); });
    } else if (kind === 'padbtnreset') { if (Save.pad.btns) { delete Save.pad.btns[arg]; if (!Object.keys(Save.pad.btns).length) delete Save.pad.btns; } Input.padMap.btns = Save.pad.btns; Save.writeBox(); this.renderCalib(); }
    else if (kind === 'padreset') { for (const k of ['steer', 'gas', 'brake']) { delete Input.padMap[k]; delete Save.pad[k]; } Save.writeBox(); this.renderCalib(); }
    else if (kind === 'volant') Volant.act(arg);
    else if (kind === 'recenter') { Input.recenterTilt(); this.toast(T('Point zéro défini'), 1000); }
  },
  showCalib(back) { this.calibOpen = true; this.calibBack = back || null; if (back === 'settings') this.closeSettings(); document.body.classList.add('calib'); this.renderCalib(); $('calib').classList.add('on'); },
  closeCalib() {
    Input.cancelLearn(); this.calibOpen = false; document.body.classList.remove('calib'); $('calib').classList.remove('on'); const b = this.calibBack; this.calibBack = null;
    if (b === 'settings') this.showSettings(); else if (b === 'hub') this.enterHub();
  },
  updateCalib() {
    const I = Input.state, f = $('calFill'), v = clamp(I.steer, -1, 1);
    f.style.left = (v >= 0 ? 50 - v * 50 : 50) + '%'; f.style.width = Math.abs(v) * 50 + '%';
    $('calG').classList.toggle('on', I.throttle > 0); $('calB').classList.toggle('on', I.brake > 0);
  },
  toggleFullscreen() {
    try {
      const d = document, el = d.documentElement;
      if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
    } catch (e) { this.toast(T('Plein écran indisponible'), 1500); }
  },

  /* ---------- carrière : écrans (nouvelle carrière, QG, bilan de saison) ---------- */
  openCareer() {
    this.endSpecial(); this.hideTitle(); this.setMode('career');
    if (!this.career.started) this.showNewc(); else this.enterHub();
  },
  hideNewc() { this.newcOpen = false; $('newc').classList.remove('on'); this.syncMenu(); },
  raceSeed() { const c = this.career; return (hash2(c.seed, c.season * 16 + c.round) * 2147483000) | 0; },
  /* prépare la manche suivante (circuit, conditions, grille) et affiche le QG */
  enterHub() {
    this.hideTitle(); this.hideNewc(); this.hideSeason(true); $('results').classList.remove('on');
    this.setMode('career');
    const cr = this.career;
    if (cr.summary) { this.showSeason(); return; }
    this.prepare(this.raceSeed()); cr.inRace = null;          // au QG, aucune course n'est en cours (avant : « course interrompue » s'affichait à chaque reprise d'une carrière et après chaque épreuve)
    this.renderHub(); this.hubOpen = true; this.barAt = null; $('hub').classList.add('on'); this.syncMenu();
    this.storyChain({}, () => this.recitHub());                           // prologue, rival, choix de sponsor... puis les scènes du récit (R6)
  },
  hideHub() { this.hubOpen = false; $('hub').classList.remove('on'); this.syncMenu(); },
  renderHub() {
    const cr = this.career, C = CFG.career, dv = C.divs[cr.div], v = this.venue || Career.venue(cr), st = Career.standings(cr), rv = this.cars[cr.rival];
    $('hubTitle').innerHTML = '<span style="color:' + dv.col + '">' + T(dv.name).toUpperCase() + '</span>';
    $('hubSub').textContent = T('{k} · saison {s} · manche {a}/{b} · niveau {l}', { k: T((CAT[cr.cat] || CAT.stock).name), s: cr.season, a: cr.round + 1, b: Career.races(cr), l: Career.level(cr) }) + (cr.sid > 1 ? ' · ' + T('{n}e saison ici', { n: cr.sid }) : '');
    $('hubMoney').textContent = fmtMoney(cr.money);
    const tg = (t, cls) => '<span class="tg' + (cls ? ' ' + cls : '') + '">' + t + '</span>';
    const pct = (x) => (x >= 1 ? '+' : '−') + Math.round(Math.abs(x - 1) * 100) + ' %';
    let tags = tg(CatCareer.dist(cr, v)) + (cr.cat === 'derby' ? '' : tg('≈ ' + Math.round(raceSecs(v.laps, v.track, cr.cat) / 60) + ' min'));
    if (v.grip < 1) tags += tg(T('adhérence') + ' ' + pct(v.grip), v.tone || '');
    if (v.wear !== 1) tags += tg(T('usure') + ' ' + pct(v.wear), v.tone || '');
    if (v.pts > 1) tags += tg(T('points ×{n}', { n: String(v.pts).replace('.', ',') }), 'hot');
    tags += tg(T(PHYS_MODES[physNo(cr.phys)].name)) + tg(T('piste {n} °C', { n: Math.round(Weather.tTrack) }) + (Weather.windSpd >= 1 ? ' · ' + T('vent {n} m/s', { n: Math.round(Weather.windSpd) }) : ''));
    if (v.weather && v.weather.rainP >= 0.1) tags += tg(T('pluie possible {n} %', { n: Math.round(v.weather.rainP * 100) }), 'cool');
    const myRank = Career.rankOf(cr, 0), me = cr.table[0];
    let h = '<div class="hubcard"><h3>' + T('PROCHAINE MANCHE') + '</h3><div class="big">' + T(v.name) + '</div><div class="note" style="margin:0 0 2px;opacity:.7">' + T(TRACKS[v.track].name) + ' · ' + Math.round(TRACKS[v.track].len / 10) / 100 + ' km</div><div class="tags">' + tags + '</div><div class="note" style="margin:0;opacity:.8">' + T(v.note) + '</div>' +
      '<div class="note" style="opacity:.8">' + (Weekend.on(cr) ? Weekend.gridNote(cr) : cr.round === 0 ? T('Départ : tirage au sort') : T('Départ : classement du championnat ({n})', { n: ord(myRank) })) + '</div></div>';
    h += '<div class="hubcard"><h3>' + T('CONTRATS DE LA MANCHE') + '</h3><div class="note">' + T('Seul l\'objectif le plus haut validé paie.') + '</div>';
    for (const o of this.sponsors) h += '<div class="sp t' + o.tier + '"><div><b>' + o.brand + '</b><span>' + o.text + '</span></div><em>+' + fmtMoney(o.reward) + '</em></div>';
    h += '</div>';
    if (cr.contract) h += '<div class="hubcard"><h3>' + T('CONTRAT DE SAISON') + '</h3><div class="sp t2"><div><b>' + T(cr.contract.brand) + '</b><span>' + cr.contract.text + ' · ' + Career.contractProgress(cr) + '</span></div><em>+' + fmtMoney(cr.contract.reward) + '</em></div></div>';
    h += '<div class="hubcard"><h3>' + T('RIVAL') + '</h3><div><b style="color:#ff8a8a">★ #' + rv.num + ' ' + rv.name + '</b> · ' + T('{p} pts (toi : {m})', { p: cr.table[rv.id].p, m: me.p }) + '</div><div class="note" style="margin:2px 0 0">' + T('Finis devant lui : prime de {m}.', { m: fmtMoney(Argent.rivalPay(cr, v)) }) + ' ' + T('Rivalité {h}/10 · rancune {g}.', { h: Math.round(cr.heat || 0), g: Math.round((cr.drivers[cr.rival] && cr.drivers[cr.rival].grudge || 0) * 10) / 10 }) + '</div></div>';
    if (cr.last) h += '<div class="note">' + T('Dernière manche : {r} · +{p} pts ({v})', { r: cr.last.rank ? ord(cr.last.rank) : T('abandon'), p: cr.last.pts, v: T(cr.last.venue) }) + '</div>';
    { const di = Career.divInfo(cr); h += '<div class="note">' + T(di.flat ? 'Championnat du monde, niveau interne {n} : seuils et primes ci-contre.' : 'Division : primes {p} % de la régionale.', { n: T(dv.name), p: Math.round(di.pay / CFG.career.divs[0].pay * 100) }) + (di.upK ? ' ' + T('Monter : primes +{p} %.', { p: Math.round((di.upK - 1) * 100) }) : '') + '</div>'; }
    h += '<div class="note">' + T('Niveau des adversaires : division {d} (allure {p} %), expérience +{a}, adaptation {c} %, revue à la fin de la saison.', { d: T(CFG.career.divs[cr.div].name), p: Math.round(CFG.career.divs[cr.div].pace * 100), a: CFG.career.divs[cr.div].prog, c: (cr.coach && cr.coach.adj > 0 ? '+' : '') + Math.round(((cr.coach && cr.coach.adj) || 0) * 1000) / 10 }) + '</div>';          // C37 : les trois mécanismes, pas seulement le dernier delta
    if (typeof Weekend !== 'undefined' && Weekend.fmtOf(cr.cat).playoffs && cr.div === CFG.career.divs.length - 1) h += '<div class="note">' + T('Phase finale : après la manche {n}, les 8 premiers repartent à 1 000 pts + 10 par victoire.', { n: Career.races(cr) - 3 }) + '</div>';
    if (Patron.on(cr)) h += '<div class="note">' + T('Fans : {b} · cote {a}/100 — un seul compteur : il ouvre sponsors et pilotes, et paie les produits dérivés. Tu conduis {d} ; tes compteurs personnels (XP, fans, interviews) restent les tiens, pas ceux du pilote engagé.', { a: Math.round(Career2.fanRating(cr)), b: fmtInt(cr.fans), d: escH(Patron.drv(cr, 0).name) }) + '</div>';
    $('hubNext').innerHTML = h;
    $('hubStand').innerHTML = '<h3 style="margin:0 0 6px;font-size:12px;letter-spacing:.1em;opacity:.8">' + T('CHAMPIONNAT') + '</h3>' + this.standRows(st, cr, dv) +
      '<div class="note">' + T('▲ Montée : {a} · ▼ Descente : {b}', { a: dv.promote ? T('{n} premiers', { n: dv.promote }) : T('aucune (division reine)'), b: dv.relegate ? T('{n} derniers', { n: dv.relegate }) : T('aucune') }) + '</div>';
    $('hubGo').firstChild.textContent = T(cr.round === 0 ? 'LANCER LA SAISON' : 'COURSE') + ' ';
    this.syncInboxBadge();
    const me2 = $('hubStand').querySelector('.me'); if (me2 && me2.scrollIntoView) { try { me2.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
  },
  /* audit 8 (lot A3) : classement des constructeurs. rows = [{ t, p, w, ids }] ; mt = ton écurie ; cr (facultatif) : noms des deux pilotes */
  teamRows(rows, mt, limit, cr) {
    let h = '';
    rows.forEach((r, i) => {
      if (limit && i >= limit && r.t !== mt) return;
      const q = Meta.team(r.t); if (!q) return;
      const who = cr && r.ids ? r.ids.map((id) => (id ? (cr.drivers[id] ? cr.drivers[id].name : '#' + id) : Career2.nameOf(cr))).join(' · ') : '';
      h += '<div class="st' + (r.t === mt ? ' me' : '') + '"><b>' + (i + 1) + '</b><i style="background:' + hex6(q.body) + '"></i><span>' + escH(T(q.name)) + (r.w ? ' · ' + (r.w === 1 ? T('1 vict.') : r.w + ' ' + T('vict.')) : '') + (who ? '<small class="tdv">' + escH(who) + '</small>' : '') + '</span><em>' + r.p + '</em></div>';
    });
    return h;
  },
  standRows(st, cr, dv, limit) {
    const N = st.length; let h = '';
    st.forEach((r, i) => {
      if (limit && i >= limit && r.id !== 0) return;
      const c = this.cars[r.id], rank = i + 1, cls = ['st'];
      if (r.id === 0) cls.push('me'); else if (r.id === cr.rival) cls.push('rv');
      if (dv.promote && rank === dv.promote + 1) cls.push('cut'); else if (dv.relegate && rank === N - dv.relegate + 1) cls.push('cut');
      if (dv.promote && rank <= dv.promote) cls.push('up'); else if (dv.relegate && rank > N - dv.relegate) cls.push('dn');
      h += '<div class="' + cls.join(' ') + '"><b>' + rank + '</b><i style="background:' + hex6(c.color) + '"></i><span>' + (cr.chase && cr.chase.includes(r.id) ? '◆ ' : '') + (r.id === cr.rival ? '★ ' : '') + '#' + c.num + ' ' + escH(r.n || c.name) + (r.w ? ' · ' + (r.w === 1 ? T('1 vict.') : r.w + ' ' + T('vict.')) : '') + '</span><em>' + r.p + '</em></div>';
    });
    return h;
  },
  /* audit 8 (lot J) : la fin de saison en cinq écrans courts (bilan sportif, finances, contrats, ce qui change, pré-saison), rendus par
     15zzzc-intersaison.js. Avant : un seul écran de primes (« TOTAL » des seules primes de fin de saison), puis les offres, le sponsor et
     le récit dans trois fenêtres à la suite, sans retour possible. 15zq-histoire.js garde son propre bilan pour les histoires */
  showSeason() {
    const cr = this.career, m = cr.summary; if (!m) return this.enterHub();
    this.seasonOpen = true; this.syncMenu(); this.race.state = 'menu';
    this.renderSeason(); $('season').classList.add('on');
  },
  hideSeason(keep) { this.seasonOpen = false; $('season').classList.remove('on'); if (!keep && this.career.summary) { this.career.summary = null; this.persist(); } this.syncMenu(); },
  careerContinue(car) {          // après les résultats d'une manche : récit, puis bilan de saison ou QG (car : sur la page Voiture)
    $('results').classList.remove('on');
    const cr = this.career, lr = cr.last, rep = this.report && this.report.career;
    const x = { last: lr ? { rank: lr.rank, out: !lr.rank, venue: lr.venue, wet: this.maxWet || 0, sky: this.venue ? this.venue.sky : 'day' } : null, grudge: rep && rep.grudge || 0 };
    const go = () => this.storyChain(x, () => { if (cr.summary) { this.showSeason(); return; } this.enterHub(); if (car) this.hubGo('car', 'car'); });
    const iv = this._iv; this._iv = null;
    if (iv && Career2.wantsInterview(cr, iv)) this.showInterview(iv, go); else go();
  },
  afterSeason() {                // dernier écran (ou « passer ») : le récit de fin de saison s'il n'est pas encore passé, puis le QG
    const cr = this.career, sm = cr.summary, go = () => { this.hideSeason(); this.enterHub(); };
    if (sm && !(sm.ui && sm.ui.sty)) { if (sm.ui) sm.ui.sty = true; this.persist(); $('season').classList.remove('on'); this.storyChain({ summary: sm }, go); } else go();
  },

  /* ---------- réglages de la voiture ---------- */
  showSetup() { setPhysMode(this.mode === 'career' ? this.career.phys : this.profile.opt.phys); this.setupOpen = true; this.renderSetup(); $('setup').classList.add('on'); },
  closeSetup() { this.setupOpen = false; $('setup').classList.remove('on'); },
  setupV() { return Math.min(70, 0.85 * this.player.P.vMax); },          // vitesse de l'estimation : 250 km/h, ou moins pour les voitures lentes (avant : « à 250 km/h » sur une tondeuse)
  setupDisc() { return this.mode === 'career' && this.career && CAT[this.career.cat] ? CAT[this.career.cat].disc : this.curDisc ? this.curDisc.id : 'stock'; },
  setupEffects() {             // ce que changent les réglages actuels, par rapport à une voiture neutre
    const pr = this.profile, S = Sport.setup(pr.setup, this.setupDisc()), K = Tyres.fold(S.comp, Tyres.menuDisc()), mk = (set) => ({ P: this.player.P, dz: { f: 0, r: 0, l: 0, rt: 0 }, draft: 0, dmg: 0, tire: 0, vf: this.setupV(), th: 0, comp: K, tt: COMP[K].topt, fuel: FUEL.tank * S.fuel / 10, S: set, fx: Sport.of(this.setupDisc()).fx });
    const zero = Object.assign({}, S, { df: 0, press: 0, camber: 0, bal: 0, stiff: 0, bias: 0, gear: 0 }), a = carPerf(mk(zero), {}), b = carPerf(mk(S), {});
    return { v: (b.vMax - a.vMax) * 3.6, g: (b.grip / a.grip - 1) * 100, a: (b.accel / a.accel - 1) * 100, br: (b.brake / a.brake - 1) * 100, w: (setupWear(S, Sport.of(this.setupDisc()).fx || SETUP_FX, Phys.setupK) - 1) * 100 };
  },
  renderSetup() {
    const S = this.profile.setup, dId = this.setupDisc(), Sp = Sport.of(dId), D = Tyres.menuDisc(), fx = this.setupEffects(), sg = (x, d) => (x > 0 ? '+' : '') + x.toFixed(d).replace('.', ',');
    $('suSub').textContent = T(Phys.real ? 'Conduite réaliste : les réglages ont leur plein effet.' : 'Conduite facile : les réglages ont la moitié de leur effet.') + ' ' + T('Les changements sont conservés pour ce profil.');
    let h = '<div class="pre">' + SETUP_PRESETS.filter((p) => Sp.setup.length >= 5 || p.id === 'balanced').map((p) => '<div class="comp" data-su="preset:' + p.id + '" role="button">' + T(p.name) + '</div>').join('') + '</div>';
    for (const d of setupDef(dId)) if (Sp.setup.includes(d.key)) h += '<div class="stp"><div class="sl"><b>' + T(d.label) + '</b><small>' + T(d.hint) + '</small></div><div class="pm' + (S[d.key] <= -5 ? ' no' : '') + '" data-su="' + d.key + ':-1" role="button">−</div><div class="val">' + (S[d.key] > 0 ? '+' : '') + S[d.key] + '</div><div class="pm' + (S[d.key] >= 5 ? ' no' : '') + '" data-su="' + d.key + ':1" role="button">+</div></div>';
    h += '<h3 class="sech">' + T('GOMMES DE DÉPART') + '</h3><div class="pre">' + Tyres.list(D).map((i) => '<div class="comp' + (Tyres.fold(S.comp, D) === i ? ' on' : '') + '" data-su="comp:' + i + '" role="button"><i style="background:' + Tyres.info(i, D).col + '"></i>' + T(Tyres.info(i, D).name) + '</div>').join('') + '</div>';
    if (Phys.fuel && canRefuel(Epoques.disc(DISC[dId]))) h += '<div class="stp"><div class="sl"><b>' + T('Carburant au départ') + '</b><small>' + T('Moins d\'essence : voiture plus légère, mais arrêt plus tôt') + '</small></div><div class="pm" data-su="fuel:-1" role="button">−</div><div class="val">' + S.fuel * 10 + ' %</div><div class="pm" data-su="fuel:1" role="button">+</div></div>';
    $('suRows').innerHTML = h;
    const ef = (lab, v, d, unit, less) => '<div class="effect"><span>' + lab + '</span><em class="' + (Math.abs(v) <= 0.05 ? '' : v > 0 === !less ? 'up' : 'dn') + '">' + sg(v, d) + unit + '</em></div>';
    $('suSide').innerHTML = '<h3 class="sech" style="margin-top:0">' + (this.profile.opt.units ? T('EFFET ESTIMÉ (À {v} MPH)', { v: Math.round(this.setupV() * 2.23694 / 10) * 10 }) : T('EFFET ESTIMÉ (À {v} KM/H)', { v: Math.round(this.setupV() * 0.36) * 10 })) + '</h3>' + ef(T('Vitesse de pointe'), this.profile.opt.units ? fx.v * 0.621371 : fx.v, 1, this.profile.opt.units ? ' mph' : ' km/h') + ef(T('Adhérence en virage'), fx.g, 1, ' %') + ef(T('Accélération'), fx.a, 1, ' %') + ef(T('Freinage'), fx.br, 1, ' %') + ef(T('Usure des pneus'), fx.w, 0, ' %', 1) +
      (!Sp.setup.includes('df') ? '' : '<div class="note" style="margin-top:10px">' + T('Conseil : sur un superspeedway, moins d\'appui et des rapports longs ; sur un short track ou sous la pluie, plus d\'appui.') + '</div>');
  },
  setupAct(a) {
    if (this.parcFerme && this.race.state !== 'menu' && this.race.state !== 'finished') { this.toast(T('Parc fermé : réglages figés depuis les qualifications'), 2600); return; }          // A13
    const S = this.profile.setup, [k, v] = a.split(':');
    if (k === 'preset') { const p = SETUP_PRESETS.find((x) => x.id === v); if (p) Object.assign(S, p.v); }
    else if (k === 'comp') S.comp = clamp(+v, 0, COMP.length - 1);
    else if (k === 'fuel') S.fuel = clamp(S.fuel + +v, 1, 10);
    else if (k in S) S[k] = clamp(S[k] + +v, -5, 5);
    this.applyUpgrades(this.player); this.persist(); this.renderSetup();
  },
  /* plan du prochain arrêt (pause) : renderPausePlan et planAct sont dans 15zj-strategie.js (audit 7 : l'ancienne version, remplacée, est retirée) */

  beginRace() {                // DÉMARRER : la grille est déjà en place (menu) ; sinon on prépare une nouvelle course
    if (this.mode === 'career' && !this.special && Temps.left(this.career) > 0) { Temps.toRace(this.career); this.applyUpgrades(this.player); }          // course lancée avant l'heure : les jours qui restent passent d'un coup
    this.hideHub();
    const R = this.race;
    if (R.state === 'menu' && this.mode === 'career' && !this.special && !this._rcGrid && Recit.due(this.career, 'grid', this.career.round + 1).length) {          // R6 : scènes de grille du récit, puis la course
      this._rcGrid = 1; return this.recitPlayDue('grid', this.career.round + 1, () => { this.persist(); this.beginRace(); });
    }
    this._rcGrid = 0;
    if (R.state === 'menu' && this.fond) { this.startRace(this.seed); R.state = 'menu'; }          // la course du menu n'était que préparée : même graine, avec son décor et ses voitures
    if (R.state === 'menu') { this.parcFerme = false; R.state = 'grid'; R.t = 0; if (this.mode === 'career' && !this.special) { this.career.inRace = { round: this.career.round | 0, spent: 0 }; this.persist(); this.recitRace(); this.raceHint(); } } else if (this.mode === 'career') { this.enterHub(); return; } else this.startRace();
    if (R.state === 'grid' && (this.netRun || (typeof Duo !== 'undefined' && Duo.on) || this.special)) this.detail(T('Règles de ce mode : pas d\'avant-course ni de tour de formation ; arrêt obligatoire et deux gommes selon la longueur, comme en course rapide.'), 3600);          // A46
    const wk = this.mode === 'career' && !this.special && R.state === 'grid' && Weekend.on(this.career);          // R4 : séances du week-end avant la course (passées, simulées ou jouées)
    const q = wk ? Weekend.go(this) : this.profile.opt.qualy && !this.special && R.state === 'grid' && Sport.of(this).quali;          // derby, camions monstres, drift : pas de tour chronométré, on part de la place choisie
    if (q) Qualy.start(this, Qualy.practiceWanted && Qualy.practiceWanted(this));           // essais libres courts d'abord (réglage), puis qualifications au format de la série ou du réglage
    else if (R.state === 'grid') Avant.want(this);          // R8 : avant-course télé (sinon après les qualifications, Qualy.go)
    if (wk && this.wkRun && this.wkRun.k === 'sprint') this.flagBanner = { txt: T('COURSE SPRINT'), cls: 'fin', until: this.time + 2.4 };
    if (wk && this.wkRun && this.race.state !== 'qualy' && ['prefinal', 'heats', 'survival', 'lcq', 'freestyle'].includes(this.wkRun.k)) this.flagBanner = { txt: Weekend.name(this.wkRun).toUpperCase(), cls: 'fin', until: this.time + 2.4 };          // A44/A47 ; volet C : manches conduites
  },
  onAgain() {                  // bouton principal des résultats (R9 : les cas des modules, autrefois 6 surcouches, dans l'ordre où elles s'appliquaient)
    if (this.againDirt() || this.againTour() || this.againHist() || this.againModes() || this.againPar() || this.againSide()) return;
    if (this.special) { const s = this.special; if (s.id === 'duo') { Duo.start(this, s.track, s.disc, s.ai, s.pl); return; } this.startSpecial(s.id, s.track, s.disc); } else if (this.mode === 'career') this.careerContinue(false); else this.beginRace(); },                  // bouton des résultats
  onEnter() {                  // Entrée : démarrer (menu / garage / résultats) ou recommencer la course en cours
    if (Comptoir.on) { Comptoir.end(); return; } if (Podium.on) { Podium.end(); return; }          // R9 : passe la célébration (ancienne surcouche de 15zf-extras.js)
    if (Replay.on.v || Photo.on) return;
    if (Grille.passe(this)) return;          // tour de lancement ou de formation : Entrée le passe (15zzha-grille.js)
    if (this.avantOpen) { const ae = document.activeElement, av = ae && ae.dataset ? ae.dataset.av : ''; if (av && av !== 'go') { ae.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return; } Avant.go(this); return; }
    if (this.qresOpen) { Qualy.go(this); return; }
    if (this.m2Open && this.m2Scr === 'defi' && !this.settingsOpen) { if (Defi.incoming && !Defi.incoming.bad) this.defiGo(); else this.defiLater(); return; }          // défi reçu : Entrée le relève
    if (this.settingsOpen || this.howOpen || this.calibOpen) return;
    if (this.newcOpen) { this.ncNext(); return; }
    if (this.seasonOpen) { this.seasonNext(); return; }
    if (this.quickOpen) { this.quickEnter(); return; }
    if (this.titleOpen) { this.titleEnter(); return; }
    if (this.careersOpen) { this.titleEnter(); return; }
    if (this.hubOpen) { this.hubEnter(); return; }
    if (this.mode === 'career') { if (this.race.state === 'finished' && $('results').classList.contains('on')) this.onAgain(); return; }    // en carrière, on ne recommence pas une manche
    if (this.race.state === 'menu') { this.beginRace(); return; }
    if (this.race.state === 'finished' && (this.qm || this.champRun) && $('results').classList.contains('on')) { this.onAgain(); return; }          // championnat, duels : la suite, pas la même course
    if (Duo.on && this.race.state !== 'finished') { this.toast(T('Écran partagé : recommencer se fait dans la pause, pour tout le monde'), 2400); return; }
    if (this.race.state !== 'finished') {          // course en cours : un 2e appui dans les 2,5 s est demandé (un appui par erreur effaçait la course)
      const now = performance.now(); if (!this._enterAt || now - this._enterAt > 2500) { this._enterAt = now; this.toast(T('Appuie encore sur Entrée pour recommencer la course'), 2500); return; }
    }
    this._enterAt = 0; this.startRace();
  },
  exportSave() {
    const text = Save.exportText(); $('slText').value = text;
    try {
      const a = document.createElement('a'), d = new Date(), ymd = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
      a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = CFG.brand.name.toLowerCase() + '-' + ymd + '.json';
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      this.slotMsg(T('Fichier téléchargé (partie seulement : ni le compte en ligne, ni les replays). Le texte est aussi dans la zone ci-dessous.'));
    } catch (e) { this.slotMsg(T('Téléchargement impossible : copie le texte de la zone ci-dessous.')); }
  },
  /* la carrière est une seconde « progression » (argent, améliorations, statistiques) : même forme que la course rapide ; les réglages (opt) sont partagés */
  linkCareer() {
    const c = this.root.career, o = Save.careerOpt(c); Object.defineProperty(c, 'opt', { get: () => o, enumerable: false, configurable: true }); this.career = c; Ecuries.sync(this.root);      // la carrière lit ses propres options de course ; audit 8 (lot G) : noms et couleurs des écuries (joueur, puis écurie de cette carrière)
    if (c.inRace) {          // course de carrière interrompue (page rechargée, onglet fermé) : la manche est à refaire, l'argent dépensé pendant la course est rendu (audit 6)
      const m = c.inRace.spent | 0; c.money = (c.money || 0) + m; c.inRace = null; Save.save(this.root);
      setTimeout(() => this.toast(m > 0 ? T('Course de carrière interrompue : la manche est à refaire, {m} dépensés pendant la course t\'ont été rendus', { m: fmtMoney(m) }) : T('Course de carrière interrompue : la manche est à refaire'), 5000), 400);
    }
  },      // la carrière lit ses propres options de course (niveau, règles, dégâts, conduite, aides) et les réglages communs
  setMode(m) {
    this.mode = m; this.profile = m === 'career' ? this.career : this.root;
    document.body.classList.toggle('career', m === 'career');
    this.applyUpgrades(this.player); this.applyOptions();
  },

  retirePlayer() {             // abandon volontaire (menu pause), panne sèche, voiture détruite
    const p = this.player;
    if (p.out || this.race.state === 'finished') return;
    this.leavePit(p, false); this.pitReq = false;
    p.retired = true; p.out = true; this.stats.outs++;
    this.setPause(false);
    /* écran partagé : le joueur 1 abandonne, les autres finissent leur course (Duo.endCheck prononcera la fin) */
    if (Duo.on && Duo.racing()) { Duo.say(0, T('ABANDON · les autres continuent'), 5); this.toast(T('Joueur 1 abandonne : les autres continuent'), 2600); return; }
    this.onPlayerOut();
  },

  onPlayerOut() {
    if (Duo.on && Duo.racing() && this.race.state === 'green') return;          // écran partagé : les autres roulent encore
    const R = this.race; this.qmOut();
    R.state = 'finished'; R.endT = 0; this.resT = 9;
    this.settle();
    if (this.mode === 'career' && !this.special && !this.qm && this.resChamp()) { this._resGel = false; this.resTable(); this._resGel = true; }          // les points sont donnés à cet instant : le classement affiché aussi (avant : les autres roulaient encore, et le 11e avait moins de points que le 12e)
  },

  /* tours : distance cumulée le long de l'axe (robuste aux marches arrière) ; arrivée à `laps` tours */
  progress(c, dt) {
    const R = this.race, prev = c.dist;
    if (R.state === 'qualy') { c.dist += Track.wrapDelta(c.pj.s, c.prevS); c.prevS = c.pj.s; return; }
    c.dist += Track.wrapDelta(c.pj.s, c.prevS); c.prevS = c.pj.s;
    if (c.secLast) {          // R1 : secteurs = tiers de la distance du tour ; un secteur n'est chronométré que d'un bout à l'autre, en course lancée
      const sec = Math.floor(c.dist * 3 / Track.total);
      if (sec !== c.secIdx) {
        const fw = sec === c.secIdx + 1, tc = fw ? this.time - dt * (c.dist - sec * Track.total / 3) / Math.max(1e-6, c.dist - prev) : this.time;
        if (fw && c.secOk && !R.rolling && !c.lapPart && !c.finished) {
          const k = ((sec - 1) % 3 + 3) % 3, v = tc - c.secStart, sb = R.sb || (R.sb = [null, null, null]);
          /* audit 8 (lot D) : couleur figée au moment où le secteur tombe, comme à la télé : violet = meilleur de la course, vert = ton meilleur, jaune = plus lent */
          const cl = c.secCls || (c.secCls = ['', '', '']), sl = c.secLap || (c.secLap = [-1, -1, -1]);
          cl[k] = !sb[k] || v < sb[k].t ? 'ob' : !(c.secBest[k] <= v) ? 'pb' : 'sl'; sl[k] = Math.floor((sec - 1) / 3);
          if (!sb[k] || v < sb[k].t) sb[k] = { t: v, c };
          c.secLast[k] = v; if (!(c.secBest[k] <= v)) c.secBest[k] = v;
        }
        c.secStart = tc; c.secOk = fw; c.secIdx = sec;
      }
    }
    const idx = Math.floor(c.dist / Track.total);
    if (idx > c.lapIdx) {
      const saut = c.dist - idx * Track.total > c.dist - prev + 1;          // distance donnée d'un coup (tour rendu, reprise après un drapeau rouge) : la ligne n'a pas été franchie à ce pas. Sans ce contrôle, le tour valait des centaines de secondes, même négatives
      if (saut) c.lapPart = true;
      const tCross = saut ? this.time : this.time - dt * (c.dist - idx * Track.total) / Math.max(1e-6, c.dist - prev);
      if (idx >= 1 && !c.lapPart && !c.finished) {          // le tour de rentrée ne compte pas : le vainqueur y prenait le « meilleur tour » après l'arrivée (pas le bout de tour entre le drapeau vert d'un départ lancé et la ligne : 15n-race.js)
        c.lastLap = tCross - c.lapStart;
        const lapBad = !!c._lapBad; c._lapBad = false;          // A38 : tour annulé (limites de piste) : ni meilleur tour, ni record, ni fantôme
        if (!lapBad && !(c.bestLap <= c.lastLap)) c.bestLap = c.lastLap;
        const fl = !lapBad && !R.rolling && (!R.fl || c.lastLap < R.fl.t);          // audit 8 (lot D) : meilleur tour de la course (encart des chronos, tour de classement)
        if (fl) R.fl = { t: c.lastLap, c };
        c._lapBadDone = lapBad;
        if (c === this.player && !R.rolling) { Rules.board(this); this.onPlayerLap(idx, c.lastLap, c.rank); if (idx < R.laps && !this._lapSaid && Sport.of(this).chrono) this[fl ? 'toast' : 'detail'](lapBad ? T('Tour {n} : {t} · annulé (limites de piste)', { n: idx, t: fmtTime(c.lastLap) }) : fl ? T('Tour {n} : {t} · meilleur tour en course', { n: idx, t: fmtTime(c.lastLap) }) : T('Tour {n} : {t}', { n: idx, t: fmtTime(c.lastLap) }), 2200); }
      }
      if (idx >= 1 && Phys.fuel && !c.lapPart) { const used = c.fuelAtLap - c.fuel; if (used > 0.8 * FUEL.k) c.fuelPerLap = c.fuelPerLap ? 0.6 * c.fuelPerLap + 0.4 * used : used; }
      if (Phys.fuel) c.fuelAtLap = c.fuel;          // aussi au premier passage d'un départ lancé : sinon le tour suivant comptait double (1,8 tour affiché avec de quoi en faire 3,5)
      c.lapStart = tCross; c.lapIdx = idx; c.lapPart = saut;
      if (R.stages && R.stageNo < R.stages.length && idx >= R.stages[R.stageNo] && R.state === 'green') Rules.stageEnd(this, R.stageNo++);      // fin de manche (le premier à boucler ce tour est le leader)
      if (idx >= R.laps && !c.finished && R.flag === 'yellow' && R.cphase && R.finishCount === 0 && (R.gwc || 0) < 3 && this.profile.opt.stages !== 2 && Rules.stageSeries(this)) {      // pas d'arrivée sous neutralisation : prolongation
        R.laps++; R.gwc = (R.gwc || 0) + 1; this.flagBanner = { txt: 'PROLONGATION', cls: 'yel', until: this.time + 2.5 }; this.toast('Prolongation : il faudra 2 tours en vert', 2600);
      }
      if (idx >= R.laps && !c.finished) {
        c.finished = true; c.finishPos = ++R.finishCount; c.finishTime = tCross - R.greenTime + (R.tOff || 0); c.finishDist = c.dist;
        Rules.finishPen(this, c);          // audit 8 (lot E) : secondes de pénalité restantes, reclassement (avant : surcouche de 15zw)
      }
    }
    if (this.qm && this.qm.top && c.dist >= this.qm.top && !c.finished && R.state === 'green') { c.finished = true; c.finishPos = ++R.finishCount; c.finishTime = this.time - dt * (c.dist - this.qm.top) / Math.max(1e-6, c.dist - prev) - R.greenTime; c.finishDist = c.dist; Rules.finishPen(this, c); }          // course de côte : l'arrivée est au sommet, pas à la ligne
    c.lapNo = Math.max(1, idx + 1);
  },

  onTimeLimit() {            // temps limite après l'arrivée du vainqueur : classé à sa place du moment, l'IA ramène la voiture
    const p = this.player, R = this.race; this.updateRanking();
    this.toast(T('Temps limite après l\'arrivée du vainqueur : classé P{r}', { r: p.rank }), 3200);
    R.state = 'finished'; R.endT = 0; this.resT = 9;
    this.settle();
    this.leavePit(p, false); AI.make(p, this.rng, p.pj.lat, false);
    p.ctrl = (c, dt) => AI.control(c, dt, this);
  },
  onPlayerFinish() {         // drapeau à damier : l'IA prend le volant pour le tour d'honneur
    if (Duo.on && Duo.racing() && this.race.state === 'green' && !(this.derby && this.derby.done)) return;          // écran partagé : Duo.endCheck rappellera quand tous auront fini
    const p = this.player, R = this.race;
    if (R.fl && R.fl.c === p && p.finishPos > 0 && Sport.of(this).chrono && typeof Weekend !== 'undefined' && Weekend.flPoint(this.mode === 'career' && this.career ? this.career.cat : this.curDisc && this.curDisc.id)
      && ((this.mode === 'career' && Weekend.on(this.career) && !(this.wkRun && this.wkRun.k === 'sprint') && Weekend.points(this.career.cat, 'race', p.finishPos, false) > 0)
        || (this.champRun && p.finishPos <= 10) || (this.netRun && typeof NetRoom !== 'undefined' && NetRoom.champ && p.finishPos <= 10))) {          // annoncé seulement là où le point est réellement ajouté
      this.stats.flPoint = (this.stats.flPoint || 0) + 1; this.toast(T('Meilleur tour en course et dans les points : le point bonus est pour toi !'), 4200); this.flagBanner = { txt: T('POINT DU MEILLEUR TOUR'), cls: 'fin', until: this.time + 3 }; }          // surprise sport : le point du meilleur tour
    R.state = 'finished'; R.endT = 0; this.resT = 9;
    this.settle();
    AI.make(p, this.rng, p.pj.lat, false);
    p.ctrl = (c, dt) => AI.control(c, dt, this);
  },

  setBanner(txt, cls) {
    const b = $('banner'); const key = txt + '|' + cls;
    if (b._k === key) return; b._k = key; const t = T(txt); b.textContent = t; b.className = (txt ? 'on ' : '') + (t.length > 9 ? 'long ' : '') + (cls || '');
  },

  updateHud(dt) {
    this.podiumTick(dt);          // R9 : célébration d'arrivée, préparée pendant la course (15zf-extras.js, ancienne surcouche)
    const R = this.race, N = this.fieldN || this.cars.length;
    // bannière : décompte / départ / arrivée
    if (R.state === 'grid') this.setBanner(R.redGrid ? '' : 'PRÊT', '');
    else if (R.state === 'countdown') { const n = Math.max(1, Math.ceil(R.goTime - R.t)); this.setBanner(String(n), 'red'); if (this._cdN !== n) { this._cdN = n; Sound.beep(520, 0.14, 0.25); } }
    else if (R.state === 'green' && this.time - R.greenTime < 1.3) { this.setBanner('GO !', 'go'); if (this._cdN !== 0) { this._cdN = 0; Sound.beep(920, 0.5, 0.3); } }
    else if (R.state === 'finished' && R.endT < 3.5) this.setBanner(this.player.out ? 'ABANDON' : 'ARRIVÉE', this.player.out ? 'red' : 'fin');
    else if (this.flagBanner && this.time < this.flagBanner.until) this.setBanner(this.flagBanner.txt, this.flagBanner.cls);
    else this.setBanner('', '');
    if (R.state === 'finished' && R.endT > 3 && this._podDone && !$('results').classList.contains('on')) $('results').classList.add('on');

    this.hudT += dt; this.towerT += dt; this.resT += dt;
    if (this.hudT >= 0.08) {
      this.hudT = 0;
      const p = this.player, set = (id, v) => { const el = $(id); if (el._v !== v) { el._v = v; el.textContent = v; } };
      set('spd', String(this.speedOut(Math.hypot(p.vx, p.vz))));
      set('gearN', p.gear ? String(p.gear) : 'N'); { const rf = $('rpmFill'), w = Math.round(clamp(p.rpm || 0, 0, 1) * 100) + '%'; if (rf._w !== w) { rf._w = w; rf.style.width = w; rf.classList.toggle('red', (p.rpm || 0) > 0.95); const dr = $('dialR'); dr.style.strokeDasharray = parseInt(w, 10) + ' 200'; dr.setAttribute('class', (p.rpm || 0) > 0.95 ? 'x' : ''); } }          // monoplaces : le même régime en cadran (#dial)
      { const me = $('mech'); let t = '', cls = ''; if (p.flat) { t = T('CREVAISON'); cls = 'bad'; } else if (p.heat > 108) { t = T('MOTEUR {n} °C', { n: Math.round(p.heat) }); cls = p.heat > 122 ? 'bad' : 'warn'; } else if (p.pit && p.pit.wing) t = ''; else if (p.lost & 2) t = T(partLost(p, 1)); else if (p.lost & 4) t = T(partLost(p, 2));
        if (me._t !== t) { me._t = t; me.textContent = t; me.className = cls; me.style.display = t ? 'block' : 'none'; } }
      this._rkS = p.rank;          // B43 : la place affichée suit le classement, sans retard qui contredit le tour
      { const e = p.ers != null ? p.ers : p.energy, eb = $('erBar'); if (eb.hidden !== (e == null)) eb.hidden = e == null;
        if (e != null) { const w = Math.round(e) + '%', ef = $('erFill'), c = e < 12 ? 'low' : p.attackT > 0 || (p.ers != null && p.ersMode === 2) ? 'use' : p.ers != null && p.ersMode === 0 ? 'rec' : ''; if (ef._w !== w) { ef._w = w; ef.style.width = w; $('dialE').style.strokeDasharray = parseInt(w, 10) + ' 200'; } if (ef.className !== c) { ef.className = c; $('dialE').setAttribute('class', c); } } }          // batterie : bleu, orange quand on la dépense à fond, vert quand on recharge
      { const B = document.body.classList, o = this.profile.opt, ck = ChaseCam.mode === 3 && !o.ckhud && R.state !== 'menu' && !p.gone, tw = $('tower'), nt = ck || tw.classList.contains('lhide') || tw.classList.contains('pcache'), mono = !!this.curDisc && MONO.has(this.curDisc.body) && !B.contains('touch');          // ck : vue Cockpit, écran presque vide (la voiture a ses propres compteurs) ; notower : la place et les écarts passent dans l'encart des tours
        if (B.contains('ck') !== ck) B.toggle('ck', ck); if (B.contains('notower') !== nt) B.toggle('notower', nt); const sb = $('spdBox').classList; if (sb.contains('mono') !== mono) sb.toggle('mono', mono); }
      const QH = this.qm && this.qm.hud; set('posN', 'P' + (QH ? QH.pos : this._rkS)); set('posT', '/' + (QH ? QH.n : N));          // montée chronométrée : ta place provisoire et la distance jusqu'au sommet
      set('lapNo', QH ? QH.lap : this.qm && this.qm.id === 'elim' ? T('EN PISTE : {n}', { n: this.elimLive().length }) : T('TOUR {a}/{b}', { a: Math.min(p.lapNo, R.laps), b: R.laps }));
      set('lapCur', p.lapIdx >= 0 ? fmtTime(this.time - p.lapStart) : '0:00' + (I18N.lang === 'en' ? '.0' : ',0'));          // B45   // le chrono part à la ligne
      set('lapLast', fmtTime(p.lastLap)); set('lapBest', fmtTime(p.bestLap)); Classement.chips(this);
      { const lb = $('lapBest'), ob = !!(R.fl && R.fl.c === p); if (lb._ob !== ob) { lb._ob = ob; lb.classList.toggle('ob', ob); } }          // audit 8 (lot D) : ton meilleur tour en violet quand c'est le meilleur de la course
      set('surf', p.surface === 3 ? T('BAC À GRAVIER') : p.surface === 2 ? T('HORS PISTE') : p.surface === 1 ? T('ACCOTEMENT') : '');
      set('mode', R.flag === 'yellow' ? T('DRAPEAU JAUNE') : R.state === 'green' && !this.qm && !Fun.active() ? '' : this.mode === 'career' ? T('S{s} · MANCHE {a}/{b}', { s: this.career.season, a: Math.min(this.rnd + 1, Career.races(this.career)), b: Career.races(this.career) }) : KartFun.active() && !this.netRun && Fun2.cup ? T('KART FUN · COURSE {a}/4', { a: Fun2.cup.round }) : T(Fun.party() ? 'COURSE FUN' : KartFun.active() ? 'KART FUN' : !this.qm ? 'COURSE' : this.qm.id === 'elim' ? 'ÉLIMINATION' : this.qm.id === 'inv' ? this.qm.tag : this.qm.id === 'soir' ? SOIR.steps[this.qm.step] : DUEL.rounds[this.qm.r]).toUpperCase());
      $('assistTag').classList.toggle('on', Assist.active > 0.3 && R.state === 'green');
      { let w = '', hard = false; const v = Math.hypot(p.vx, p.vz);
        if (this.profile.opt.hint && R.state === 'green' && !p.out && !p.pit && !p.finished && p.surface === 0 && v > 25) { const over = v - Assist.limit(p, 1.0); if (over > 1.5) { w = T(over > 7 ? 'FREINE !' : 'LÂCHE'); hard = over > 7; } }
        if (!w && (p.feLift || p.fuelSave) && R.state === 'green' && R.flag !== 'yellow' && !p.ai && !p.out && !p.pit && !p.finished && v > 25 && p.brk < 0.1 && v > Assist.limit(p, 1.0, 6)) w = T('LÈVE LE PIED');          // batterie ou essence trop justes : dire où lever le pied, pas seulement qu'il le faut
        const we = $('warn'); if (we._t !== w) { we._t = w; we.textContent = w; } we.classList.toggle('on', !!w); we.classList.toggle('hard', hard); } $('mode').classList.toggle('yel', R.flag === 'yellow');
      $('flagFrame').classList.toggle('on', R.flag === 'yellow');
      { const o = this.order, i = p.rank - 1, on = R.state === 'green' && !p.out && !p.finished, vr = Math.max(30, Math.hypot(p.vx, p.vz));
        const ah = on && i > 0 ? o[i - 1] : null, be = on && i < o.length - 1 ? o[i + 1] : null;
        const ga = ah && !ah.gone && !ah.out ? Math.max(0, (ah.dist - p.dist) / vr) : 99, gb = be && !be.gone && !be.out ? Math.max(0, (p.dist - be.dist) / vr) : 99;
        set('gapA', ah && ga < 99 && !this.derby ? '▲ ' + ah.tag + ' ' + dec(ga, 1) + ' s ' + T('devant') : ''); set('gapB', be && gb < 99 && !this.derby ? '▼ ' + be.tag + ' ' + dec(gb, 1) + ' s ' + T('derrière') : ''); }          // N-B6 : des mots, pas un signe à deviner
      MiniMap.draw(this);
      set('dmgPct', fmtPct(p.dmg)); { const e = $('dmg'), d = p.dmg >= 1 ? '' : 'none'; if (e.style.display !== d) e.style.display = d; }          // une seule fois : le schéma de la voiture montre déjà les dégâts, pièce par pièce
      set('tirePct', Math.round(p.tire * 100) + ' % · ' + T(Tyres.info(p.comp).name) + (p.gd > 0.25 ? ' · ' + T('SALES') : '') + (p.sf > 0.4 ? ' · ' + T('BRÛLANTS') : '') + (Phys.temp ? ' · ' + Math.round(p.tt) + '°' : ''));          // B47 : tout se cumule          // B52 : 0 % sur la grille (l'usure du tour de lancement ne s'affiche pas) ; B41 : nom de gomme en toutes lettres
      { const tf = $('tireFill'); tf.style.width = Math.round(p.tire * 100) + '%'; tf.style.background = UIC.lvl(p.tire, 0.45, 0.75); const fun = !!(this.curDisc && this.curDisc.fun) || Fun.active(), tb = $('tire'), d = fun && p.tire < 0.45 ? 'none' : ''; if (tb.style.display !== d) tb.style.display = d; }          // derby, tondeuses, camions monstres : l'usure ne s'affiche que si elle compte
      /* essence : ce qu'elle permet de rouler si l'on peut en remettre, sinon la marge à l'arrivée, et seulement quand elle est juste */
      { const fe = $('fuel'), ok = Phys.fuel && RaceK.fuel > 0 && !this.derby, per = ok ? Strat.lapFuel(this, p) : 0, laps = per > 0 ? p.fuel / per : 99, rf = R.state === 'qualy' || (!RaceK.noRefuel && Sport.of(this).stops === 'plan'), m = laps - Strat.left(this, p), on = ok && (rf || m < 1.5), dsp = on ? 'block' : 'none';
        if (fe.style.display !== dsp) fe.style.display = dsp;
        if (on) { const x = rf ? laps : m, low = rf ? laps < 1.5 : m < 0, mid = rf ? laps < 3 : m < 0.4; set('fuelTxt', T(rf ? 'reste {n} tours' : 'marge {s}{n} tours', { s: m < 0 ? '−' : '+', n: dec(Math.abs(x), 1) })); const ff = $('fuelFill'); ff.style.width = Math.round(clamp(rf ? p.fuel / FUEL.tank : 0.35 + m * 0.4, 0, 1) * 100) + '%'; ff.style.background = low ? UIC.bad() : mid ? '#ffb020' : UIC.good(); } }
      set('wx', this.wxLine());
      const pit = p.pit; let pl = '', fr = -1;
      /* B49 : « Emplacement » (pas « boîte », confondu avec la boîte de vitesses), cumulé avec la pénalité, masqué hors phase d'arrêt et à distance nulle au lancement */
      const boxTxt = this.boxDist != null && !pit && (R.state === 'green' || R.state === 'qualy') && Math.round(this.boxDist) > 0 ? T('Emplacement : {d} m', { d: Math.max(0, Math.round(this.boxDist)) }) + (p.limiter ? ' · ' + T('LIMITEUR') : '') : '';
      if (p.pen && !pit) pl = T(p.pen.k === 'sg' ? 'STOP-AND-GO : stands avant le tour {n}' : 'PÉNALITÉ : stands avant le tour {n}', { n: p.pen.by + 1 }) + (boxTxt ? ' · ' + boxTxt : '');
      else if (boxTxt) pl = boxTxt;
      else if (pit) { if (pit.stage === 'in') pl = T('Stands · entrée'); else if (pit.stage === 'service') { pl = this.pitLabel ? this.pitLabel(pit) : T('Réparation {s} s', { s: dec(Math.max(0, pit.dur - pit.t), 1) }); fr = pit.t / pit.dur; } else pl = T('Sortie des stands'); }
      else if (this.pitReq) pl = T('Stand demandé');
      else if (p.dmg >= 30 && !p.out && R.state === 'green' && !this.derby) pl = T('Stands conseillés') + ' · ' + (Input.state.touch ? T('MENU') : Input.state.pad ? T('croix') : Input.keyLabel('pit'));
      set('pitLine', pl);
      $('pitBar').style.display = fr >= 0 ? 'block' : 'none'; if (fr >= 0) $('pitFill').style.width = Math.round(fr * 100) + '%';
      { const b = $('btnPit'), k = this.pitCtx(), t = T(k === 'game' ? 'APPUIE !' : k === 'lim' ? 'LIMITEUR' : 'MENU'); if (b._t !== t) { b._t = t; b.textContent = t; b.classList.toggle('ctx', !!k); b.classList.toggle('ctx-lim', k === 'lim'); b.classList.toggle('ctx-game', k === 'game'); b.setAttribute('aria-label', T(k === 'game' ? 'Mini-jeu des stands : appuie au bon moment' : k === 'lim' ? 'Limiteur de vitesse des stands' : 'Menu rapide')); } b.classList.toggle('on', k === 'lim' ? !!p.limiter : this.pitReq || !!pit); }          // B50 : trois rôles, trois couleurs
      const f = $('dmgFill'); f.style.width = Math.round(p.dmg) + '%'; f.style.background = UIC.lvl(p.dmg, 35, 70);
    }
    if (this.towerT >= 0.25) { this.towerT = 0; this.drawTower(); }
    Classement.tick(this, dt);
    MFD.tick(this, dt);          // écran multifonction (refonte R2)          // classement plein écran (Tab / L3 maintenus), bascule de l'écart (G / R3)
    if (R.state === 'finished' && this.resT >= 0.4) { this.resT = 0; this.drawResults(); }
    /* R8 : anciennes surcouches : feux du départ arrêté (15n-race.js), jaune local et VSC (15z-incidents.js), bandeaux du lancement et des
       qualifications (15za-joueur.js), faux départ (15zk-finitions.js) ; R7 : commandes tactiles (15zg-phone.js) */
    this.lightsHud(); this.incHud(); VscDelta.hud(this); this.formHud(); this.jumpHud();
    this.phoneHudTick(dt); Coince.tick(dt); HudPlace.tick(dt);
    this.qmHud();          // mode Élimination : temps avant la prochaine (15zzzh-modes4.js)
    this.scoreHud(dt);          // R14 : derby (survivants, temps restant) et drift (écarts en points) : 15zd-modes.js, ancienne surcouche
  },

  /* météo à l'écran : rien tant qu'il fait sec ; la pluie qui tombe, celle qui arrive et la piste mouillée (le reste est dans la page Météo du menu rapide) */
  wxLine() {
    const W = Weather, P = W.plan, R = this.race, p = this.player; if (Salles.on() || this.derby) return '';          // derby, arènes : pas de tours, donc pas de « pluie dans 2 tours »
    const t = R.state === 'green' || R.state === 'finished' ? this.time - (R.wxT0 != null ? R.wxT0 : R.greenTime) : R.state === 'qualy' ? R.t : 0, lap = p.lastLap > 0 && p.lastLap < 1e5 ? p.lastLap : lapRace(Track.def, this.curDisc), left = Strat.left(this, p), tr = (d) => Math.max(1, Math.round(d / lap));
    const dans = (a, b, d) => (tr(d) < 2 ? T(a) : T(b, { n: tr(d) }));
    if (W.rain > 0.08) { const d = P.rainEnd - t; return T(Ambiances.neige ? 'NEIGE' : 'PLUIE') + ' ' + fmtPct(W.rain * 100) + (d > 0 && d < 4 * lap && d < left * lap ? ' · ' + dans('fin dans 1 tour', 'fin dans {n} tours', d) : ''); }
    const at = RedFlag.at != null && !R.redDone ? RedFlag.at : P.rainAt >= t && P.rainEnd > P.rainAt ? P.rainAt : null, d = at == null ? 0 : at - t;
    if (d > 0 && d < 12 * lap && d < left * lap) return dans('Pluie dans 1 tour', 'Pluie dans {n} tours', d);
    return W.lineWet() > 0.1 ? T('PISTE HUMIDE') + ' · ' + fmtPct(W.lineWet() * 100) : W.wet > 0.1 ? T('Hors trajectoire : mouillé') : '';
  },

  /* texte d'écart : retard sur le leader en secondes (~65 m/s), tours de retard, arrivée */
  gapText(c) {
    if (this.race.state === 'grid' || this.race.state === 'countdown') return '—';          // pas d'écart avant le départ
    const lead = this.order[0];
    if (this.qm && this.qm.id === 'elim') { const t = this.qmGap(c); if (t) return t; }
    if ((c.gone || c.out) && !c.finished) return T('ABD');          // cassée après la ligne : elle est arrivée
    if (c.finished) return c === lead ? T('FIN') : fmtGap(Math.max(0, c.finishTime - lead.finishTime));          // B44
    if (c === lead) return T('LEADER');
    // écart en secondes : distance de retard divisée par la vitesse moyenne réelle d'un tour (et non plus une vitesse fixe de 234 km/h, fausse pour un kart)
    const R = this.race, lap = (x) => (x && isFinite(x.lastLap) && x.lastLap > 0 && x.lastLap < 1e6 ? x.lastLap : 0), v = Track.total / (lap(lead) ? Math.min(lap(lead), 1.15 * lead.bestLap) : lapRace(Track.def, this.curDisc));          // allure du meneur pour tous : sinon le 13e, plus lent, pouvait afficher un écart plus petit que le 12e
    if (lead.finished) {          // le vainqueur a passé la ligne : temps déjà écoulé depuis son arrivée + ce qu'il reste à faire
      const ref = isFinite(lead.finishDist) ? lead.finishDist : lead.dist, d = ref - c.dist;
      if (d >= Track.total) { const n = Math.floor(d / Track.total); return '+' + n + ' ' + T(n > 1 ? 'tours' : 'tour'); }          // B44 : en toutes lettres
      return fmtGap(Math.max(0, this.time - R.greenTime + (R.tOff || 0) - lead.finishTime + Math.max(0, d) / (Track.total / (lap(lead) || lap(c) || lapRace(Track.def, this.curDisc)))));          // même allure pour tous : l'ordre des écarts suit celui des voitures (avant : le 14e pouvait afficher un écart plus petit que le 13e)
    }
    const d = lead.dist - c.dist;
    if (d >= Track.total) { const n = Math.floor(d / Track.total); return '+' + n + ' ' + T(n > 1 ? 'tours' : 'tour'); }
    return fmtGap(Math.max(0, d / v));          // B44/B45 : même format que le HUD
  },
  drawTower() { Classement.tower(this); Classement.chrono(this); },          // refonte R1 : tous les pilotes, écart ou intervalle, gomme, arrêts, état (js/15zzb-classement.js)
  /* seul face au chrono ou en leçon : ni place, ni vainqueur, ni pilote du jour (avant : « VICTOIRE ! 1er sur 22 », même sans médaille) */
  soloRun() { const s = this.special, m = s && MODE2[s.id]; return Drift.seul(this) || !!s && (s.id === 'ta' || !!(m && (m.solo || m.custom))); },
  drawResults() {
    if (this.netRun && this.paused) this.setPause(false);          // en ligne, la course se finit même en pause : le menu pause restait ouvert par-dessus les résultats
    const o = this.order, p = this.player, R = this.race, lead = o[0], solo = this.soloRun();
    $('resTitle').textContent = T(p.dsq ? 'DISQUALIFIÉ' : p.out ? 'ABANDON' : solo ? (!this.special ? 'PASSAGE TERMINÉ' : this.special.id === 'ta' ? 'CHRONO TERMINÉ' : 'LEÇON TERMINÉE') : p.rank === 1 ? 'VICTOIRE !' : 'ARRIVÉE');
    $('againTxt').textContent = T(this.mode === 'career' ? 'CONTINUER' : 'COURSE SUIVANTE');
    const duo = this.special && this.special.id === 'duo' && Duo.p2 ? [p].concat(Duo.players()) : null, duoPos = (c) => (c.out && !this.derby ? T('Abandon') : 'P' + (c.finishPos || c.rank));
    $('resSub').textContent = (p.out ? T(p.retired ? 'Abandon volontaire' : 'Voiture trop abîmée (dégâts 100 %)') + ' · ' + T('tour {a}/{b}', { a: Math.min(p.lapNo, R.laps), b: R.laps })
      : solo && !this.special ? T(Drift.fiche(this).d)
      : solo ? (MODE2[this.special.id] ? T(MODE2[this.special.id].goal) : T('Meilleur tour') + ' : ' + fmtTime(p.bestLap))
      : T('Tu termines {r} sur {n} · temps {t}', { r: ord(p.rank), n: o.length, t: fmtTime(p.finishTime) }))
      + (this.flashbacks ? ' · ⏪ ' + T(this.flashbacks > 1 ? '{n} flashbacks' : '{n} flashback', { n: this.flashbacks }) + (this.flashbacks >= 3 ? ' · ' + T('résultat assisté (trophées de victoire exclus)') : '') : '');          /* C35 v3 : marque visible du résultat obtenu avec flashbacks */
    if (duo) {          // à plusieurs sur un écran : le titre parle de tous les joueurs, pas du seul joueur 1 (avant : « ABANDON » alors que le joueur 2 gagnait)
      $('resTitle').textContent = T(duo.some((c) => c.rank === 1 && (!c.out || this.derby)) ? 'VICTOIRE !' : 'ARRIVÉE');
      $('resSub').textContent = duo.map((c, i) => T('Joueur {n}', { n: i + 1 }) + ' : ' + duoPos(c)).join(' · ');
    }
    this.resTable();          // R9 : tout le classement, façon télé (la liste défile ; ta ligne reste visible)
    const r = this.report;
    if (r && r.special) {
      const s = r.special, nm = specialName(s.id); $('againTxt').textContent = T('REJOUER'); $('btnGarage').textContent = T('MODES');
      const rg = $('resGains'), html = '<h3>' + (duo && duo.length > 2 ? T('Écran partagé à {n}', { n: duo.length }) : T(nm)).toUpperCase() + '</h3>' + (s.hist ? '' : '<div style="font-size:26px;margin:8px 0">' + (s.id === 'ta' && !s.week ? [1, 2, 3, 4] : [1, 2, 3]).map((q) => '<span class="medal' + (s.medal >= q ? ' m' + q : '') + '" style="width:26px;height:26px"></span>').join('') + '</div><div class="g"><span>' + T(MEDAILLES[s.medal]) + (s.first ? ' · ' + T('nouveau record !') : '') + '</span><em></em></div>') + (isFinite(s.best) ? '<div class="g"><span>' + T('Meilleur tour') + '</span><em>' + fmtTime(s.best) + '</em></div>' : '') + (solo && !s.out ? '' : '<div class="g"><span>' + T('Position') + '</span><em>' + (s.out ? T('Abandon') : ord(s.rank)) + '</em></div>');
      let html2 = html;
      if (s.cup) html2 += '<div class="note">' + T('Coupe : manche {a}/{b} · tu es {r}', { a: s.cup.round, b: s.cup.n, r: ord(s.cup.me) }) + '</div>' + s.cup.table.map((q, i) => '<div class="g' + (q.me ? ' me' : '') + '"><span>' + (i + 1) + '. ' + escH(q.name) + '</span><em>' + q.p + '</em></div>').join('') + (s.cup.done ? '<div class="note"><b>' + T('Coupe terminée !') + '</b></div>' : '');
      if (duo) html2 += duo.map((c, i) => '<div class="g"><span>' + T('Joueur {n}', { n: i + 1 }) + '</span><em>' + duoPos(c) + '</em></div>').join('');
      if (rg._h !== html2) { rg._h = html2; rg.innerHTML = html2; }
    } else if (r) {
      $('btnGarage').textContent = T(this.mode === 'career' ? 'RETOUR AU QG' : 'COURSE RAPIDE');          // B53
      const gh = r.career && r.career.cnt ? this.bilanHtml(r) : '';          // carrière : ce que la course t'a donné (15zzzp-bilan.js) ; ailleurs, chaque mode écrit le sien plus bas
      const rg = $('resGains'); if (gh ? rg._h !== gh : rg.querySelector('.rbil')) { rg._h = gh; rg.innerHTML = gh; }
      if (gh) this.bilanRun(r);
    }
    /* R9 : ce que chaque module ajoute (autrefois 10 surcouches), dans l'ordre où elles s'appliquaient */
    this.resQuick(); this.resQm(); this.resSide(); this.resPar(); this.resModes(); this.resSync(); this.resScore(); this.resHist(); this.resDirt(); this.resTour(); this.resEndu();
    this.resDod(); this.resCoach(); this.resHl(); this.resSteward(); this.resJournal(); this.resDefi(); this.resNiv();
  },
  /* une ligne discrète sous le titre : étoiles gagnées, niveau de joueur, ce qui vient d'être débloqué */
  resNiv() { const e = $('resNiv'), h = Progres.line(this.report); if (e._h === h) return; e._h = h; e.innerHTML = h; },
  /* R9 : classement façon télé : places gagnées depuis la grille, écart (ou score), meilleur tour (le plus rapide en violet),
     et en carrière les points de la manche et la place au championnat avec sa flèche */
  resTable() {
    if (this.report && this.report.inv && this.report.inv.tab) { this._dod = null; this.invTimes(this.report.inv); return; }          // course de côte : les temps des douze, pas la seule voiture en piste
    if (this._resGel) return;          // abandon en carrière : classement figé avec les points (Game.onPlayerOut)
    const p = this.player, score = this.scoreRace(), ch = this.resChamp(), tm = Sport.of(this).chrono, last = !score,          // derby, drift : pas de temps au tour
      o = last ? this.order.filter((c) => !c.out).concat(this.order.filter((c) => c.out)) : this.order, lead = o[0], pos = (c) => (last ? o.indexOf(c) + 1 : c.rank);          // abandon : les voitures arrêtées en bas, comme pour les points
    let fl = Infinity; for (const c of o) if (c.bestLap > 0 && c.bestLap < fl) fl = c.bestLap;
    this._dod = this.dodPick();
    const mv = (c) => { if (score || !(c.grid > 0) || c.out) return '<s class="mv"></s>'; const d = c.grid - pos(c); return '<s class="mv ' + (d > 0 ? 'up' : d < 0 ? 'dn' : 'eq') + '">' + (d > 0 ? '▲' + d : d < 0 ? '▼' + (-d) : '–') + '</s>'; };
    const val = (c) => (!score && c.finished && c === lead ? fmtTime(c.finishTime) : this.gapText(c)) + (c.penAdded > 0 ? ' <small class="pn">' + T('dont {s} s de pénalité', { s: c.penAdded }) + '</small>' : '');          // audit 8 (lot E) : pénalité ajoutée au temps
    let h = (!this.derby && o.some((c) => c.out) && o.some((c) => !c.out) ? '<div class="note">' + T('Abandons classés après les finisseurs.') + '</div>' : '') + '<div class="row rhead"> <b>' + T('P') + '</b><s class="mv"></s><i></i><span>' + T('Pilote') + '</span><em>' + T(this.derby ? 'Dégâts' : this.qm && score ? 'État' : score ? 'Score' : 'Écart') + '</em><u class="bl">' + (tm ? T('Meilleur tour') : '') + '</u>' + (ch ? '<small class="pt">' + T('Pts') + '</small><small class="ch">' + T('Champ.') + '</small>' : '') + '</div>';
    for (const c of o) {
      if (c !== p && c.gone && this.soloRun()) continue;          // leçon seul en piste : les 21 autres n'étaient pas là (avant : 21 « abandons »)
      const best = c.bestLap > 0 && isFinite(c.bestLap), f = best && c.bestLap === fl;
      h += '<div class="row' + (c === p ? ' me' : '') + (c === this._dod ? ' dodr' : '') + '"><b>' + pos(c) + '</b>' + mv(c) + '<i style="background:' + hex6(c.color) + '"></i><span>#' + c.num + ' ' + escH(c.name) + '</span><em>' + val(c) + '</em><u class="bl' + (f ? ' fl' : '') + '">' + (!tm ? '' : best ? fmtTime(c.bestLap) : '—') + '</u>' + (ch ? ch.cell(c) : '') + '</div>';
    }
    const l = $('resList'); if (l._h !== h) { l._h = h; l.innerHTML = h; }
  },
  /* championnat de la carrière : le classement juste avant la manche (relevé par Game.settle) comparé au classement après */
  champSnap() {
    this._ch0 = null; this._ch1 = null;
    const cr = this.mode === 'career' && !this.special && this.career; if (!cr || !cr.table) return;
    const p = {}, r = {}; Career.standings(cr).forEach((x, i) => { p[x.id] = x.p; r[x.id] = i + 1; });
    this._ch0 = { p, r };
  },
  resChamp() {
    const s = this._ch0, cr = this.career; if (!s || !cr || !cr.table || this.mode !== 'career') return null;
    if (!this._ch1) { const r = {}, d = {}; let any = false; Career.standings(cr).forEach((x, i) => { r[x.id] = i + 1; d[x.id] = x.p - (s.p[x.id] || 0); if (d[x.id]) any = true; }); this._ch1 = { r, d, any }; }
    const A = this._ch1;          // B58 : colonnes constantes en carrière, « — » quand aucun point
    return { cell: (c) => { const d = A.d[c.id] || 0, r0 = s.r[c.id], r1 = A.r[c.id], m = r0 && r1 ? r0 - r1 : 0;
      return '<small class="pt">' + (d > 0 ? '+' + d : '—') + '</small><small class="ch">' + (r1 ? r1 + (m > 0 ? ' <s class="up">▲' + m + '</s>' : m < 0 ? ' <s class="dn">▼' + (-m) + '</s>' : '') : '—') + '</small>'; } };
  },
  /* pilote du jour : le plus de places gagnées depuis la grille (au moins 2), sinon le vainqueur */
  dodPick() {
    if (this.scoreRace() || this.soloRun() || (this.qm && (this.qm.id !== 'inv' || this.qm.tr || this.qm.duel))) return null;
    let best = null, bg = 1;
    for (const c of this.order) { if (c.absent || c.out || !(c.grid > 0)) continue; const g = c.grid - c.rank; if (g > bg) { best = c; bg = g; } }
    return best || this.order.find((c) => !c.out && !c.absent) || null;
  },
  resDod() {
    const rg = $('resGains'), c = this._dod; if (!rg) return;
    let b = rg.querySelector('.dod');
    if (!c || (this.report && this.report.dirt)) { if (b) b.remove(); return; }
    const g = c.grid > 0 ? c.grid - c.rank : 0, h = '<small>' + T(g >= 2 ? 'PILOTE DU JOUR' : 'VAINQUEUR') + '</small> <b><i style="background:' + hex6(c.color) + '"></i>#' + c.num + ' ' + escH(c.name) + '</b><span>' + (g >= 2 ? T('parti {a}, arrivé {b} ({g} places)', { a: ord(c.grid), b: ord(c.rank), g: '+' + g }) : T('vainqueur de la course')) + '</span>';
    if (!b) { rg.insertAdjacentHTML('afterbegin', '<div class="dod"></div>'); b = rg.querySelector('.dod'); }
    if (b._h !== h) { b._h = h; b.innerHTML = h; }
  },
  /* R10 : les temps forts de la course (15zzi-temps-forts.js) : le résumé télé, puis chaque temps fort, rejoué d'un appui */
  resHl() {
    const rg = $('resGains'); if (!rg) return; let b = rg.querySelector('.hl');
    const L = Moments.top(5);
    if (!Replay.available() || (!L.length && Replay.length < 20)) { if (b) b.remove(); return; }
    const key = Moments.count + ':' + Replay.length.toFixed(1);
    if (this._hlKey !== key) { this._hlKey = key; this._hlDur = Moments.plan(this).reduce((a, c) => a + (c.t1 - c.t0) / c.sp, 0); }
    const h = '<small>' + T('TEMPS FORTS') + '</small><div class="hlb"><div class="btn sm hlgo" role="button" data-hl="sum">▶ ' + T('RÉSUMÉ') + ' · ' + Math.round(this._hlDur) + ' s</div>' + Rejeux.keepHtml() + '</div>'
      + L.map((m) => { const l = Moments.line(this, m); return '<div class="hlr k-' + m.k + '" role="button" data-hl="' + m.id + '"><em>' + l.at + '</em><b>' + escH(l.what) + '</b><span>' + escH(l.who) + '</span></div>'; }).join('');
    if (!b) { rg.insertAdjacentHTML('beforeend', '<div class="hl"></div>'); b = rg.querySelector('.hl'); }
    if (b._h !== h) { b._h = h; b.innerHTML = h; }
  },

  /* audit 8 (lot E) : les décisions des commissaires de la course (Rules.judge) : celles qui te concernent d'abord, puis les autres
     pénalités ; chacune se revoit d'un appui (repère du replay, caméra de bord de piste) */
  resSteward() {
    const rg = $('resGains'); if (!rg) return; let b = rg.querySelector('.stwl');
    const p = this.player, S = (this.stewards || []).filter((r) => r.res === 'pen' || r.res === 'warn' || (r.me && r.vn >= 6)), pens = this.penLog || [];
    const other = pens.filter((e) => !e.vid && e.why !== 'late' && e.k !== 'warn');          // pénalités sans contact (limites, stands, faux départ…)
    if ((!S.length && !other.length)) { if (b) b.remove(); return; }
    const M = typeof Moments !== 'undefined' ? Moments.list.filter((m) => m.k === 'steward') : [], nm = (id) => { const c = this.cars[id]; return c ? '#' + c.num + ' ' + c.name : ''; };
    const pen = (r) => r.res === 'warn' ? T('avertissement') : r.res !== 'pen' ? T(r.res === 'domino' ? 'effet domino' : 'pas de sanction') : r.k === 'dt' ? T('passage par les stands') : r.k === 'sg' ? T('stop-and-go') : T('{s} s', { s: r.s });
    const rows = S.map((r) => ({ r, me: r.me ? 1 : 0, t: r.t })).sort((x, y) => y.me - x.me || x.t - y.t).slice(0, 6).map(({ r }) => {
      const m = M.find((x) => x.t === r.t && x.a === this.cars[r.a].idx), det = r.d && r.b >= 0 && r.res !== 'race' && r.res !== 'noted' && r.res !== 'domino' ? T(r.d, { v: nm(r.b) }) : nm(r.a) + ' / ' + nm(r.b);
      return '<div class="hlr k-steward' + (r.me ? ' me' : '') + '"' + (m ? ' role="button" data-hl="' + m.id + '"' : '') + '><em>' + T('T{n}', { n: r.lap || 1 }) + '</em><b>' + escH(pen(r)) + '</b><span>' + escH(r.res === 'pen' || r.res === 'warn' ? nm(r.a) + ' · ' + det : det) + '</span></div>';
    });
    for (const e of other.filter((e) => e.id === p.id).slice(0, 3)) rows.push('<div class="hlr k-steward me"><em>' + T('T{n}', { n: e.lap || 1 }) + '</em><b>' + escH(e.k === 'dt' ? T('passage par les stands') : e.k === 'sg' ? T('stop-and-go') : T('{s} s', { s: e.s })) + '</b><span>' + escH(T((Rules.WHY && Rules.WHY[e.why]) || e.why)) + '</span></div>');
    const n = pens.length, h = '<small>' + T('COMMISSAIRES') + ' · ' + (n === 1 ? T('1 pénalité') : T('{n} pénalités', { n })) + '</small>' + rows.join('');
    if (!b) { rg.insertAdjacentHTML('beforeend', '<div class="stwl"></div>'); b = rg.querySelector('.stwl'); }
    if (b._h !== h) { b._h = h; b.innerHTML = h; }
  },

  /* ---------- rétroviseur, replay, photo ---------- */
  mirrorWanted() {
    const o = this.profile.opt.mirror, p = this.player, m = ChaseCam.mode;
    if (Duo.on || o === 2 || this.race.state === 'menu' || this.race.state === 'finished' || this.overlayOpen() || Replay.on.v || Photo.on || p.gone || ChaseCam.back) return false;
    return o === 1 || m >= 2;
  },
  /* boîte manuelle : passage de rapport demandé par le joueur */
  shiftGear(d) {
    const p = this.player; if (!p.manual || this.paused || Replay.on.v || this.race.state === 'menu') return;
    if (Gearbox.shift(p, d) && Sound.shift) Sound.shift(d);
  },
  /* pannes et accidents spectaculaires : messages, radio, caméra */
  onMech(car, kind) {
    const p = this.player, me = car === p;
    if (kind === 'flip') Moments.crash(this, car, 'flip');
    if (kind === 'flip') { if (me) { ChaseCam.shake = 1.3; this.toast(T('TONNEAU !'), 1500); } else if (Math.hypot(car.x - p.x, car.z - p.z) < 120) this.detail(T('#{n} {name} part en tonneau !', { n: car.num, name: car.name }), 1600); this.incident(car, 'crash', 24); }          // audit 7 : un tonneau passe par les zones d'incident (gros choc : voiture de sécurité sur ovale, jaune local puis VSC sur route) ; avant, il appelait toujours la voiture de sécurité, sans zone ni commissaires
    else if (kind === 'flat') { if (me) { this.toast(T('CREVAISON !'), 1800); this.pitReq = this.pitReq || !!this.profile.opt.autopitflat; } else if (Duo.has(car)) Duo.say(Duo.idxOf(car), T('CREVAISON ! Arrêt automatique'), 4); }
    else if (kind === 'engine') { if (me) this.toast(T('CASSE MOTEUR !'), 2500); else this.detail(T('#{n} {name} : casse moteur', { n: car.num, name: car.name }), 1800); FX.smoke(car.x, car.y + 1, car.z, car.vx * 0.5, 2, car.vz * 0.5, 1.4, 3, 0.85, 0.85, 0.9, 0.8); }
    if (typeof Chatter !== 'undefined' && Chatter.mech) Chatter.mech(this, car, kind);
  },
  toggleMirror() {
    if (Duo.on) { Duo.toggleMirror(0); return; }          // écran partagé : chacun son rétro, le réglage global ne bouge pas
    const o = this.profile.opt; o.mirror = (o.mirror + 1) % 3; this.persist();
    this.toast(T('Rétroviseur : {n}', { n: T(['Auto', 'Oui', 'Non'][o.mirror]) }), 1200);
  },
  render() {
    if (this.careersOpen || this.settingsOpen || (this.quickOpen && !this.qStage())) return;           // écrans opaques : inutile de dessiner la scène en dessous
    if (this.fond && (this.race.state !== 'menu' || Podium.scene || Photo.on || Replay.on.v)) this.complete();          // résultats d'une course simulée, rediffusion : la piste se voit
    if (!this.fond) for (const c of this.cars) if (c.vide && !c.attend && !c.absent) { if (c === this.player) this.applyPaint(); else this.habille(c, c.kind || 'stock'); }          // une voiture absente au départ revient (duo, rediffusion, podium)
    const cam = this.camera, p = this.player; Miroir.regle(!!Track.def.flip && !Showroom.montre(this));          // version en miroir : l'image est retournée (02c-miroir.js)
    if (Podium.scene) Podium.frame(cam); else if (Photo.on) Photo.apply(cam); else Vues.frame();
    this.sky.position.copy(cam.position);
    { const el = $('speedfx'), sf = this.profile.opt.sfx, v = Math.hypot(p.vx, p.vz), on = sf > 0 && !this.profile.opt.motion && !this.paused && !Photo.on && !Replay.on.v && (this.race.state === 'green' || this.race.state === 'finished') && !this.overlayOpen();
      const op = on ? clamp((v - 50) / 26, 0, 1) * (sf === 2 ? 0.55 : 0.3) : 0; if (Math.abs((el._op || 0) - op) > 0.01) { el._op = op; el.style.opacity = op.toFixed(2); }
      if (op > 0) el.style.transform = 'scale(' + (1 + Math.random() * 0.03).toFixed(3) + ') rotate(' + ((Math.random() - 0.5) * 2).toFixed(2) + 'deg)'; }
    const hideBody = ChaseCam.mode === 3 && !ChaseCam.back && this.race.state !== 'menu' && !Photo.on && !Replay.on.v && !Podium.scene && !this.intro && !this.overlayOpen();       // cockpit : on est dans la voiture, à la place du pilote
    Wipers.update(this);          // essuie-glaces
    Cockpit.set(this, hideBody && !p.gone ? p : null);          // la voiture reste visible (capot, roues) ; volant, mains et tableau de bord (15zb-vehicules.js)
    this._hid = hideBody;
    Decors.feux(this);          // panneaux lumineux des commissaires (05pb-decors.js)
    if (Duo.on && !Photo.ui) { Duo.render(this); if (Photo.shot) Photo.save(this.renderer.domElement); return; }
    CarFar.apply(this, cam);          // refonte R15 : budgets des niveaux bas (15zzk-robustesse.js)
    Arbres.step(cam);          // arbres en volume autour de la caméra (05pa-arbres.js)
    if (Photo.ui) Photo.render(this);          // la photo se développe image après image, puis ne redessine plus rien (09d-photo.js)
    else if (!Showroom.render(this) && !this.fond) Post.render(this, this.scene, cam);          // Hyper : post-traitement (sinon rendu direct) ; R7 : à l'accueil, la voiture dans son garage (15zl-accueil.js)
    Cockpit.overlay(this, cam);          // vue cockpit : volant, mains et planche de bord par-dessus l'image
    const mw = this.mirrorWanted(); Mirror.set(mw);
    const el = $('mirror'); if (el._on !== mw) { el._on = mw; el.classList.toggle('on', mw); }
    if (mw) { const r = el.getBoundingClientRect(); if (r.width > 12 && r.height > 12) Mirror.render(this.renderer, this.scene, p, { left: r.left + 3, top: r.top + 3, width: r.width - 6, height: r.height - 6 }); }          // cadre masqué (pause, photo, podium) : rien à dessiner (avant : taille −6 px, avertissements WebGL et rendu inutile à chaque image)
    if (Photo.shot && !Photo.ui) Photo.save(this.renderer.domElement);
    const rs = $('results').classList.contains('on');
    { const o = this.profile.opt, menu = this.race.state === 'menu' || this.overlayOpen() || rs, race = !menu && (this.race.state === 'green' || this.race.state === 'grid' || this.race.state === 'countdown');
      Music.update(!Replay.on.v && !Photo.on && !this.paused && ((menu && !!o.music) || (race && this.raceMusic())), menu ? 0.55 : Fun.active() ? 0.62 : 0.3, Fun.active() && race ? Fun.tempo(this) : 1); }
  },

  /* replay : complet (clips absent), résumé (R10 : clips de Moments.plan) ou ralenti instantané en pleine course (how = 'irq' :
     l'état de chaque voiture est mis de côté puis rendu tel quel, la course reprend exactement où elle s'était arrêtée) */
  openReplay(clips, how) {
    if (!Replay.available() || Replay.on.v) return false;
    if (NetRace.live && !NetRace.ended) { this.toast('La rediffusion s\'ouvre quand tout le monde est arrivé', 2600); return false; }          // en ligne, elle figeait la course : chez l'hôte, les voitures des autres joueurs s'arrêtaient net sur la piste de ses amis
    const irq = how === 'irq';
    if (!irq) { $('results').classList.remove('on'); if (typeof Skid !== 'undefined') Skid.clear(); }          // R10 : ancienne surcouche de 15zf-extras.js (traces de pneus effacées)
    this._rpOrder = this.cars.filter((c) => !c.absent).sort((a, b) => a.rank - b.rank);          // avant : ◀ ▶ suivait aussi les voitures absentes, la caméra partait dans le vide
    this._irq = irq ? this.carSnap() : null; this._irqH = irq ? Amb.heatSnap() : null;
    if (!Replay.start(this, clips, irq)) { this._irq = null; if (!irq) $('results').classList.add('on'); return false; }
    document.body.classList.add('replay'); document.body.classList.toggle('summary', !!clips); document.body.classList.toggle('irq', irq);
    $('replay').classList.add('on'); Rejeux.paint(); Sound.hold(true); Sound.hold(false); this._rpT = 0; this._rpEnd = 0; this.replayMarks(); this.updateReplayUi(1, true); return true;
  },
  /* audit 8 (lot H) : le replay a le son (avant : muet). Régime, gaz et rapport se déduisent de la vitesse enregistrée ; on entend la course depuis la caméra */
  replaySound(dt) {
    const P = Replay.P; if (!Replay.on.v || !Sound.live()) return;
    const play = P.playing && !P.done && !Photo.on && !this.paused, d = dt * P.speed;
    if (play) for (const c of this.cars) {
      if (c.gone) continue; const j = c._rs || (c._rs = { v: c.vf, a: 0 }); if (Math.abs(c.vf - j.v) > 25) { j.v = c.vf; j.a = 0; }
      const k = 1 - Math.exp(-d / 0.14), v0 = j.v; j.v += (c.vf - j.v) * k; if (d > 1e-4) j.a += ((j.v - v0) / d - j.a) * (1 - Math.exp(-d / 0.18));          // positions enregistrées 15 fois par seconde : on lisse
      const m = c.manual; c.manual = false; Gearbox.step(c, j.v, d); c.manual = m; c.thr = clamp((j.a + 2.2) / 2.6, 0, 1); c.surface = Track.surfaceAt(c.pj.lat);
    }
    Sound.update(P.fcar || this.player, this.cars, play, false, Sound.ear(this.camera, dt, P.speed, true)); Sfx.replay(this, P.fcar || this.player, play, P.speed);
  },
  openSummary() { return this.openReplay(Moments.plan(this)); },
  /* un temps fort de la liste des résultats : le replay complet, caméra de bord de piste, quelques secondes avant */
  openMoment(id) {
    const m = Moments.list.find((x) => x.id === +id); if (!m || !this.openReplay()) return;
    const P = Replay.P; P.focus = m.a; P.cam = 2; Replay.seek(m.t - Replay.base - Moments.WIN[m.k][0], this); this.updateReplayUi(1, true);
  },
  carSnap() {
    return this.cars.map((c) => { const o = {}; for (const k in c) { const v = c[k]; if (v === null || typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') o[k] = v; } o.pj$ = Object.assign({}, c.pj); return o; });
  },
  carRestore(S) {
    this.cars.forEach((c, i) => { const o = S[i]; if (!o) return; for (const k in o) if (k !== 'pj$') { try { c[k] = o[k]; } catch (e) {} } Object.assign(c.pj, o.pj$); c.group.visible = !c.gone; });          // la prochaine image recale les carrosseries
  },
  closeReplay(silent) {
    if (!Replay.on.v) return;
    if (Photo.on) this.closePhoto(true);
    const irq = this._irq; this._irq = null;
    if (!irq) Replay.seek(Replay.length, this);                             // les voitures retrouvent leur position finale
    Replay.stop(this); if (irq) { this.carRestore(irq); Amb.heatLoad(this._irqH); }                        // ralenti instantané : exactement l'état d'avant
    document.body.classList.remove('replay', 'summary', 'irq'); $('replay').classList.remove('on'); Sound.hold(this.paused); Moments.capTick(this);
    if (Rejeux.now) { if (!silent) Rejeux.leave(); return; }          // replay gardé : retour à la liste
    ChaseCam.snap(); ChaseCam.update(this.player, 0.016, this.camera);
    if (!silent && this.race.state === 'finished') $('results').classList.add('on');
  },
  replayPlay() { const P = Replay.P; if (P.clips && P.done) { Replay.clipGo(this, 0); this.updateReplayUi(1, true); return; } if (!P.playing && P.t >= Replay.length - 0.01) Replay.seek(0, this); P.playing = !P.playing; this.updateReplayUi(1, true); },
  /* vitesses de 0,1× à 8× (repris du lot 13 ; avant : 0,25× à 4×) ; d = -1 / +1 depuis le clavier (« , » et « . ») s'arrête aux bouts, le bouton fait le tour */
  replaySpeed(d) {
    const S = [0.1, 0.25, 0.5, 1, 2, 4, 8], P = Replay.P; let i = S.indexOf(P.speed); if (i < 0) i = 3;
    P.speed = S[d ? clamp(i + d, 0, S.length - 1) : (i + 1) % S.length]; this.updateReplayUi(1, true);
  },
  /* repères des temps forts sous la barre de lecture (repris du lot 13, branché sur les temps forts R10) : seulement dans le replay complet
     (le résumé et le ralenti instantané ont leurs extraits). Les plus importants d'abord (accident, changement en tête, arrivée serrée…,
     ceux du joueur avant les autres), au moins 4 s entre deux repères : au départ, trente dépassements en dix secondes ne font qu'un repère */
  replayMarks() {
    const box = $('rpMarks'), P = Replay.P, L = Replay.length; this._rpMk = [];
    if (!P.clips && !this._irq && L > 1 && typeof Moments !== 'undefined') {
      const PRI = { crash: 9, lead: 8, steward: 8, close: 7, finish: 6, record: 5, start: 5, pass: 4, fl: 3, contact: 2 }, inb = (m) => m.t - Replay.base >= 0 && m.t - Replay.base <= L;
      const c = Moments.list.filter((m) => inb(m) && PRI[m.k]).sort((a, b) => (PRI[b.k] - PRI[a.k]) || ((b.me ? 1 : 0) - (a.me ? 1 : 0)) || (b.sc || 0) - (a.sc || 0)), out = [];
      for (const m of c) { if (out.length >= 24) break; if (!out.some((o) => Math.abs(o.t - m.t) < (Moments.MUST[o.k] && Moments.MUST[m.k] ? 1.5 : 4))) out.push(m); }
      this._rpMk = out.sort((a, b) => a.t - b.t);
    }
    box.innerHTML = this._rpMk.map((m, i) => '<i class="k-' + m.k + '" data-i="' + i + '" style="left:' + (clamp((m.t - Replay.base) / Math.max(0.001, L), 0, 1) * 100).toFixed(2) + '%"></i>').join('');
    this._rpCur = -2; this._rpGo = -1;
  },
  /* repère en cours : celui où l'on vient de sauter tant qu'on est dans sa fenêtre (les fenêtres de deux repères proches se chevauchent),
     sinon, parmi ceux dont la fenêtre contient l'instant, le plus proche du temps fort lui-même ; -1 s'il n'y en a pas */
  replayCurMark() {
    const M = this._rpMk || [], t = Replay.P.t, inW = (i) => { const m = M[i], w = Moments.WIN[m.k], d = m.t - Replay.base - t; return d <= w[0] + 0.5 && d >= -w[1] - 1; };
    if (this._rpGo >= 0 && this._rpGo < M.length && inW(this._rpGo)) return this._rpGo;
    let cur = -1, bd = Infinity;
    for (let i = 0; i < M.length; i++) if (inW(i)) { const d = Math.abs(M[i].t - Replay.base - t); if (d < bd) { bd = d; cur = i; } }
    return cur;
  },
  /* aller au repère : quelques secondes avant le temps fort (fenêtre de 15zzi), la voiture concernée suivie ; la caméra choisie ne change pas */
  replayGoMark(i) {
    const m = this._rpMk && this._rpMk[i]; if (!m || !Replay.on.v || Replay.P.clips) return;
    const P = Replay.P; if (m.a != null && this.cars[m.a] && !this.cars[m.a].gone) P.focus = m.a;
    Replay.seek(Math.max(0, m.t - Replay.base - Moments.WIN[m.k][0]), this); P.playing = true; this._rpGo = i; this.updateReplayUi(1, true);
  },
  /* repère précédent / suivant (boutons ◀ ★ / ★ ▶, touches « [ » et « ] »), comptés depuis le repère en cours ; hors de tout repère,
     depuis l'instant affiché. En arrière, un repère commencé depuis plus de 1,5 s est d'abord repris à son début (comme une piste audio) */
  replayMark(d) {
    const M = this._rpMk || [], t = Replay.P.t, at = (m) => m.t - Replay.base; if (!M.length) return;
    const cur = this.replayCurMark(); let i;
    if (cur >= 0) i = d > 0 ? cur + 1 : (t > Math.max(0, at(M[cur]) - Moments.WIN[M[cur].k][0]) + 1.5 ? cur : cur - 1);
    else if (d > 0) { i = M.findIndex((m) => at(m) > t); if (i < 0) i = M.length; }
    else { i = -1; for (let k = M.length - 1; k >= 0; k--) if (at(M[k]) < t) { i = k; break; } }
    this.replayGoMark(clamp(i, 0, M.length - 1));
  },
  replayCam() { const P = Replay.P; P.cam = (P.cam + 1) % 5; this.updateReplayUi(1, true); Replay.seek(P.t, this); },
  replayFocus(d) {
    if (Replay.P.clips) { const P = Replay.P; Replay.clipGo(this, clamp(P.ci + d, 0, P.clips.length - 1)); this._rpEnd = 0; this.updateReplayUi(1, true); return; }          // R10 : résumé, extrait précédent / suivant
    const o = this._rpOrder, P = Replay.P; let i = o.findIndex((c) => c.idx === P.focus); i = (i + d + o.length) % o.length; P.focus = o[i].idx; if (P.cam === 0) P.cam = 1;
    this.updateReplayUi(1, true); Replay.seek(P.t, this);
  },
  updateReplayUi(dt, force) {
    this._rpT = (this._rpT || 0) + dt; if (this._rpT < 0.12 && !force) return; this._rpT = 0;
    const P = Replay.P, L = Replay.length, set = (id, v) => { const el = $(id); if (el._v !== v) { el._v = v; el.textContent = v; } };
    if (!this._seeking) { const v = String(Math.round(P.t / Math.max(0.001, L) * 1000)); if ($('rpSeek').value !== v) $('rpSeek').value = v; }
    set('rpPlay', P.playing ? T('PAUSER') : T('LECTURE')); set('rpSpeed', String(P.speed).replace('.', typeof I18N !== 'undefined' && I18N.lang === 'en' ? '.' : ',') + '×');          // 0,1× en français
    set('rpCam', T('CAMÉRA : {n}', { n: T(['AUTO', 'POURSUITE', 'TV', 'HÉLICO', 'EMBARQUÉE'][P.cam]) }));
    const f = P.fcar || this.player;
    if (P.clips) set('rpInfo', ' · ' + (P.keep ? T('RALENTI') : T('RÉSUMÉ') + ' ' + (P.ci + 1) + '/' + P.clips.length) + ' · #' + f.num + ' ' + f.name);
    else {
      /* repère en cours (de quelques secondes avant à un peu après le temps fort) : allumé sur la barre, nommé dans la ligne d'info */
      const M = this._rpMk || [], cur = this.replayCurMark();
      if (cur !== this._rpCur) { const box = $('rpMarks'), o = box.querySelector('.cur'), n = cur >= 0 ? box.children[cur] : null; if (o) o.classList.remove('cur'); if (n) n.classList.add('cur'); this._rpCur = cur; }
      const ln = cur >= 0 ? Moments.line(this, M[cur]) : null;
      set('rpInfo', ' · ' + fmtTime(P.t) + ' / ' + fmtTime(L) + ' · ' + (ln ? '★ ' + ln.what + (ln.who ? ' : ' + ln.who : '') : '#' + f.num + ' ' + f.name));
    }
  },

  openPhoto(car) {
    if (Photo.on) return; this._phPlay = Replay.on.v ? Replay.P.playing : false; if (Replay.on.v) Replay.P.playing = false; Sound.hold(true); Photo.open(this, car || this.player);          // 09d-photo.js ; rien ne tourne plus : le moteur du replay se tait aussi
  },
  closePhoto(silent) {
    if (!Photo.on) return; Photo.end(); Sound.hold(this.paused); if (Replay.on.v && this._phPlay) Replay.P.playing = true;
    if (!silent && !Replay.on.v) { ChaseCam.snap(); ChaseCam.update(this.player, 0.016, this.camera); }
  },
  photoTarget(d) {
    const l = this.cars.filter((c) => !c.gone && !c.absent); let i = l.indexOf(Photo.target); if (!l.length) return; i = (i + d + l.length) % l.length; Photo.target = l[i]; Photo.nette = 0; Photo.peint();          // avant : dans un replay, on passait aussi par les voitures absentes, dans le vide
  },

  /* adapte la résolution de rendu pour tenir ~60 fps sur téléphone */
  adapt(rawDt) {
    const P = this.perf; if (Photo.on || (typeof Loader !== 'undefined' && Loader.busy)) { P.acc = P.n = 0; return; }          // l'écran de chargement n'est pas du jeu lent (avant : la résolution baissait à chaque départ)
    P.acc += rawDt; P.n++;
    if (P.acc < 1.5) return;
    this.fps = P.n / P.acc; P.clock = (P.clock || 0) + P.acc; P.acc = 0; P.n = 0;
    if (document.body.classList.contains('debug') || document.body.classList.contains('showfps')) $('fps').textContent = this.fps.toFixed(0) + ' i/s · ' + T('échelle') + ' ' + P.ratio.toFixed(2) + GpuTime.label();          // refonte R15 : temps GPU (15zzk-robustesse.js)
    this.perfWatch();
    if (!P.adaptive) return;
    let r = P.ratio; const want = Pace.target(this.frameCap());
    if (this.fps < want * 0.8 && r > P.min) {
      /* baisse juste après une hausse : cette résolution est trop haute ici ; on attend de plus en plus longtemps avant de la retenter
         (avant : va-et-vient sans fin, chaque changement refait les images de travail et se voit) */
      if (P.upAt != null && P.clock - P.upAt < 15) P.wait = Math.min(240, (P.wait || 30) * 2); P.downAt = P.clock;
      r = Math.max(P.min, r - 0.15); P.good = 0;
    } else if (this.fps > want * 0.967 && r < P.max) { if (++P.good >= 3 && (P.downAt == null || P.clock - P.downAt >= (P.wait || 0))) { r = Math.min(P.max, r + 0.1); P.good = 0; P.upAt = P.clock; } }
    else P.good = 0;
    if (r !== P.ratio) { P.ratio = r; this.renderer.setPixelRatio(r); this.resize(); }
  }
};

/* ---- démarrage ---- */

Object.assign(I18N.en, { 'Nouveautés activées pour toi : tour de formation et arrêt obligatoire (Réglages, Course, pour les couper)': 'New defaults switched on for you: formation lap and mandatory pit stop (Settings, Race, to turn them off)' });          // N-B8

Object.assign(I18N.en, { 'devant': 'ahead', 'derrière': 'behind', 'dont {s} s de pénalité': 'incl. {s}s penalty', 'Abandons classés après les finisseurs.': 'Retirements are ranked after the finishers.', 'VAINQUEUR': 'WINNER', 'reste {n} tours': '{n} laps left', 'marge {s}{n} tours': 'margin {s}{n} laps', 'APPUIE !': 'TAP!', 'Mini-jeu des stands : appuie au bon moment': 'Pit mini-game: tap at the right moment', 'Limiteur de vitesse des stands': 'Pit lane speed limiter', 'Menu rapide': 'Quick menu' });          // B46/B50/B54/B55/N-B6

Object.assign(I18N.en, { 'Se règle en course rapide': 'Set in quick race', 'Se règle en carrière': 'Set in career', 'Sur écran tactile uniquement': 'Touch screen only', 'Branche une manette ou un volant pour régler': 'Plug in a pad or wheel to adjust', 'Avec une souris précise uniquement': 'Precise mouse only', 'Branche un volant à retour de force pour régler': 'Plug in a force-feedback wheel to adjust', 'Inclinaison non disponible sur cet appareil': 'Tilt not available on this device', 'Calculé en Hyper et Hyper Max uniquement': 'Only computed on Hyper and Hyper Max', 'Indisponible avec les réglages actuels': 'Unavailable with current settings', 'Glossaire': 'Glossary',
'Gomme': 'Tyre', 'Le type de pneu : tendre (rapide, s\'use vite), moyenne, dure, pluie.': 'The tyre type: soft (fast, wears quickly), medium, hard, wet.', 'Relais': 'Stint', 'La partie de course entre deux arrêts aux stands.': 'The part of the race between two pit stops.', 'Stand / box': 'Pit box', 'L\'emplacement où l\'équipe change tes pneus ; le limiteur bride la vitesse dans la voie des stands.': 'Where the crew changes your tyres; the limiter caps speed in the pit lane.', 'Drapeau jaune': 'Yellow flag', 'Accident devant : ralentis, interdit de doubler.': 'Crash ahead: slow down, no overtaking.', 'Écart / intervalle': 'Gap / interval', 'Écart : retard sur le leader. Intervalle : retard sur la voiture juste devant.': 'Gap: time behind the leader. Interval: time behind the car just ahead.', 'Manche': 'Round', 'Une course d\'un championnat ou d\'une coupe.': 'One race of a championship or cup.', 'Grille': 'Grid', 'L\'ordre de départ, décidé par les qualifications.': 'The starting order, set by qualifying.', 'Flashback': 'Flashback', 'Revenir quelques secondes en arrière et repartir de là, en nombre limité par course.': 'Jump back a few seconds and restart from there, limited per race.', 'DRS': 'DRS', 'Aileron arrière qui s\'ouvre en ligne droite quand tu es proche de la voiture devant : plus de vitesse de pointe.': 'Rear wing that opens on straights when you are close to the car ahead: more top speed.', 'Rattrapage': 'Catch-up', 'Aide optionnelle : loin derrière, ta voiture gagne un peu de vitesse.': 'Optional help: far behind, your car gains a little speed.' });

Object.assign(I18N.en, { 'au téléphone': 'on the phone', 'La Gazette du paddock': 'The Paddock Gazette', 'Niveau': 'Level', 'Les améliorations : ta voiture. Les deux partagent l\'atelier : la moins bonne rattrape les deux tiers de son retard sur l\'autre.': 'Upgrades: your car. Both share the workshop: the weaker one closes two thirds of its gap to the other.', 'La nouvelle voiture garde {k} % : {a} niveau(x) d\'améliorations et {b} niveau(x) de départements en moins.': 'The new car keeps {k}%: {a} upgrade level(s) and {b} department level(s) fewer.' });

Object.assign(I18N.en, { 'EFFET ESTIMÉ (À {v} MPH)': 'ESTIMATED EFFECT (AT {v} MPH)' });          // B40

Object.assign(I18N.en, { 'BOUTONS DE LA MANETTE': 'GAMEPAD BUTTONS', 'Bouton {n}': 'Button {n}', 'Appuie sur un bouton de la manette…': 'Press a gamepad button…', 'Bouton {n} enregistré': 'Button {n} saved' });          // B69

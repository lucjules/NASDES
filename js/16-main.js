'use strict';
/* démarrage : initialisation du jeu, boucle principale, accès console / tests */
const gameReady = Game.init();
if (gameReady && Save.truncated) setTimeout(() => { Game.toast(T('{n} carrière(s) au-delà de la limite de 60 n\'ont pas pu être reprises sur cet appareil. Exporte ta partie pour garder une copie.', { n: Save.truncated }), 6000); Save.clearTruncated(); }, 2500);
Game.ctrlJoueur = Game.playerCtrl;          // les commandes d'une vraie personne : tout autre pilote de ta voiture est automatique (15zzy-qualifs.js)
if (gameReady) GLGuard.install(Game);          // refonte R15 : perte du contexte WebGL (15zzk-robustesse.js)
let last = performance.now(), running = true;
function frame(now) {
  if (!running || !gameReady) return;
  requestAnimationFrame(frame);
  if (!Pace.go(now, last, Game.frameCap())) return;          // limite d'images/s (réglage, économie de batterie) : 15m-perf.js
  const raw = Math.min((now - last) / 1000, 0.25); last = now;
  try {
    if ((!Game.paused || Game.runPaused) && raw > 1e-4) Game.update(Math.min(raw, 0.05));          // runPaused : course en ligne, la course continue pendant la pause (15zzv-salon.js)
    Volant.frame(raw);          // retour de force : aussi en pause, pour qu'il se coupe (08b-volant.js)
    GpuTime.begin(Game.renderer); if (!Scene3D.image()) Game.render(); GpuTime.end();          // une discussion en 3D passe avant tout le reste (un menu resté ouvert dessous coupait Game.render : image noire) ; refonte R15 : temps GPU en développement (F3)
    Game.adapt(raw);
  } catch (err) { running = false; console.error(err); fatal(T('Erreur : ') + err.message); }
}
/* premier lancement : test de performance pour le niveau graphique Auto (pas en test automatique à résolution fixe) */
if (gameReady && !Save.opt.autoLv && !/[?&]fixedres=1/.test(location.search)) {
  /* pas de test graphique pendant l'écran de bienvenue, le compte ou le tutoriel :
     on attend que l'écran soit libre (au plus ~2 minutes, puis on laisse Auto prudent) */
  let tries = 0;
  const benchWhenFree = () => {
    const busy = Game.m2Open || Game.settingsOpen || Game.calibOpen || (typeof Tuto !== 'undefined' && Tuto.on);
    if (busy && ++tries < 60) { setTimeout(benchWhenFree, 2000); return; }
    if (!busy) { try { Game.runBench(false); } catch (e) { if (window.OVALIA_JOURNAL) OVALIA_JOURNAL.add('banc graphique : ' + e.message, '16-main.js'); }          /* D20 */ }
  };
  setTimeout(benchWhenFree, 700);
}
/* la boucle ne part qu'une fois la page lue en entier (ce fichier est le dernier script) : partie avant, elle dessinait sans arrêt et, sur un appareil lent,
   la fin de la page attendait son tour ; l'événement « load » tardait, et avec lui la copie hors ligne et le contrôle des records (15zzz-arbitre.js) */
const demarre = () => requestAnimationFrame((t) => { last = t; frame(t); const l = $('loading'); if (l) { l.classList.add('off'); setTimeout(() => l.remove(), 500); } });
if (gameReady) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarre, { once: true }); else demarre(); }

/* accès pour les tests / le réglage depuis la console */
window.NASDES = { Hist: typeof Hist !== "undefined" ? Hist : null, Phys, PHYS_MODES, COMP, FUEL, RaceK, Weather, SETUP_DEF, SETUP_PRESETS, setPhysMode, TRACKS, TRACK_ORDER, Career, Assist, Cond, THREE, CFG, Track, Game, Input, ChaseCam, BCam, Mirror, Replay, Photo, Gearbox, Mech, Parts, Rules, Qualy, PaceCar, Career2, SKILLS, BRANCHES, DISCIPLINES, DISC, HudX, Tuto, CatchUp, Ghost, CatCareer, CareerLife, CAREER_GOALS, CAT_LV, CAT, CATEGORIES, CAR_MODELS, upgradePrice, UIC, Look, LIVERY, Modes, MODES2, Duo, rebuildCar, applyDiscipline, PitPlay, PitGame, diffFromSkill, FIELD, REAL_LAPS, Voice, Chatter, Sfx, Music, Synth, FxSound, Car, stepCar, AI, LIVERIES, Caution, Impacts, FX, Pit, PitCrew, Sound, MiniMap, Diff, SETTINGS, Save, carPerf, collideCars, obbContact, resolveCars, hitCar, dentCar, damageFor, flushDents };

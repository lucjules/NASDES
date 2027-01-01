'use strict';
/* =====================================================================
   SAUVEGARDE EN LIGNE FIABLE (finitions, chantier 2)
   Avant : la partie ne partait en ligne qu'après une course (au plus toutes les 2 min), et une partie changée sur un autre
   appareil coupait l'envoi automatique sans rien demander. Résultat : des achats, des contrats ou des réglages perdus d'un
   appareil à l'autre, et une sauvegarde en ligne qui ne bougeait plus.
   Maintenant :
   - la partie part après CHAQUE changement enregistré (achat, contrat, livrée, réglage…), regroupé (quelques secondes
     après le dernier changement), jamais pendant que la voiture roule ;
   - elle part aussi quand on quitte le jeu ou qu'on passe à une autre appli (envoi qui survit à la fermeture si elle est petite) ;
   - l'état est toujours visible à l'accueil : « Sauvegardé il y a 12 s », « Envoi… », « Pas de réseau » ;
   - une partie plus récente en ligne (jouée sur un autre appareil) est repérée au lancement et au retour dans le jeu, et
     un choix clair est proposé (la reprendre ou garder celle-ci) au lieu d'un arrêt silencieux ;
   - le navigateur est prié de garder les données du jeu (Safari efface sinon un site non visité depuis 7 jours) ;
   - les écrans de compte sont de vrais formulaires : les gestionnaires de mots de passe les remplissent.
   Un changement est repéré à la source : le texte de la sauvegarde de l'appareil a changé depuis le dernier envoi.
   ===================================================================== */
const Cloud = (() => {
  const FKEY = 'ovalia.cloud.v1';          // « il reste quelque chose à envoyer » survit à un rechargement
  const S = { last: null, dirty: false, changedAt: 0, sending: false, sentAt: 0, okAt: 0, err: 0, retryAt: 0, conf: null, checkedAt: 0, asked: false, hiddenAt: 0 };
  const raw = () => { try { return localStorage.getItem(CFG.brand.key); } catch (e) { return null; } };
  const flag = (on) => { try { if (on) localStorage.setItem(FKEY, '1'); else localStorage.removeItem(FKEY); } catch (e) { /* rien */ } };
  const want = () => !!(Online.cfg && Online.me && Online.me.auto);
  /* la voiture roule : on n'envoie rien (la compression de la partie prendrait quelques millisecondes en pleine course) */
  const busy = (G) => {
    if (G.paused || document.body.classList.contains('inmenu') || G.overlayOpen()) return false;
    const st = G.race && G.race.state; return !!st && st !== 'menu' && st !== 'finished';
  };
  function look() {
    const r = raw(); if (r == null) return;
    if (S.last === null) { S.last = r; let f = null; try { f = localStorage.getItem(FKEY); } catch (e) { f = null; } if (f) { S.dirty = true; S.changedAt = Date.now() - 60000; } return; }
    if (r !== S.last) { S.last = r; if (!S.dirty) { S.dirty = true; flag(true); } S.changedAt = Date.now(); }
  }
  async function send(G, why) {
    if (S.sending || !want() || S.conf) return;
    const at = S.changedAt, ka = why === 'hide';
    S.sending = true; S.sentAt = Date.now(); G.homeBar();
    try {
      const r = await Online.push(false, ka);
      if (r && r.conflict) { S.conf = r; S.asked = false; }
      else { S.okAt = Date.now(); S.err = 0; if (S.changedAt === at) { S.dirty = false; flag(false); } }
    } catch (e) {
      S.err++; S.retryAt = Date.now() + Math.min(300000, 10000 * Math.pow(2, S.err - 1));          // 10 s, 20 s, 40 s… au plus 5 min
      S.errCode = e && e.code; if (e && e.code === 'size') S.retryAt = Date.now() + 3600000;
    } finally { S.sending = false; G.homeBar(); }
  }
  /* une partie plus récente en ligne ? (lancement, retour dans le jeu après une minute) */
  async function check(G) {
    const M = Online.me; if (!Online.cfg || !M || !M.auto || S.conf) return;
    S.checkedAt = Date.now();
    let r = null; try { r = await Online.rpc('ovalia_me', { p_secret: M.s }, 8000); } catch (e) { return; }
    const sv = r && r.save; if (!sv || Online.me !== M) return;
    if ((sv.rev | 0) > (M.rev | 0)) { S.conf = { conflict: true, rev: sv.rev | 0, at: sv.at, label: sv.label || '', newer: true }; S.asked = false; G.homeBar(); }
  }
  /* le choix, proposé une fois à l'accueil (ou au QG) ; ensuite il reste dans « Mon compte » et sur le bandeau de l'accueil */
  function ask(G) {
    const c = S.conf; if (!c || S.asked || G.storyOpen || G.m2Open || !(G.titleOpen || G.hubOpen)) return;
    S.asked = true;
    const lab = Online.labelText(c.label) || '—', w = Online.when(Date.parse(c.at));
    G.m3Pop(T('Ta partie a avancé ailleurs'), [T('Une partie plus récente est en ligne (envoyée {w} depuis un autre appareil) : {l}.', { w, l: lab }), T('Laquelle veux-tu garder ? L\'autre sera remplacée en ligne ; une copie de la partie de cet appareil est gardée sur l\'appareil avant tout remplacement.')],
      [['pull', T('REPRENDRE LA PARTIE EN LIGNE')], ['keep', T('GARDER CELLE DE CET APPAREIL'), 1], ['later', T('CHOISIR PLUS TARD'), 1]], (k) => {
        if (k === 'pull') resolve(G, 'pull'); else if (k === 'keep') resolve(G, 'keep');
        else G.toast(T('Envoi en pause : choisis ta partie dans Mon compte'), 3000);
      });
  }
  async function resolve(G, how) {
    try {
      if (how === 'keep') { await Online.push(true); S.conf = null; S.okAt = Date.now(); S.dirty = false; flag(false); G.toast(T('Ta partie est en ligne.') + m2Coupe(), m2Coupe() ? 4200 : 2000); }
      else { const g = await Online.pull(); if (g) { m2Import(G, g); } S.conf = null; G.toast(T('Partie récupérée.') + m2Coupe(), m2Coupe() ? 4200 : 2000); if (G.titleOpen) G.showTitle(); }
    } catch (e) { G.toast(Online.say(e), 2600); S.asked = false; }
    G.homeBar();
  }
  function tick(G) {
    if (busy(G)) return;          // en course : rien (pas même relire la sauvegarde) ; le changement est vu au retour au menu
    look();
    if (!want()) return;
    const now = Date.now();
    if (S.conf) { ask(G); return; }
    if (S.dirty && !S.sending && now >= S.retryAt && now - S.changedAt >= 3000 && now - S.sentAt >= 12000) send(G, 'auto');
  }
  /* le texte du bandeau de l'accueil */
  function status() {
    const M = Online.me; if (!Online.cfg || !M) return null;
    if (S.conf) return { t: T('Partie différente en ligne · choisir'), c: 'warn' };
    if (!M.auto) return { t: T('Envoi automatique coupé'), c: '' };
    if (S.sending) return { t: T('Envoi de la sauvegarde…'), c: '' };
    if (S.err && S.dirty) return { t: S.errCode === 'size' ? T('Partie trop grosse pour l\'envoi en ligne · exporte-la depuis Réglages') : T('Pas de réseau · nouvel essai bientôt'), c: 'warn' };
    if (S.dirty) return { t: T('Sauvegarde dans un instant'), c: '' };
    const at = S.okAt || M.at; if (!at) return { t: T('Rien d\'envoyé pour l\'instant'), c: '' };
    const s = Math.max(0, Math.round((Date.now() - at) / 1000));
    if (s < 10) return { t: T('Sauvegardé à l\'instant'), c: 'ok' };
    if (s < 60) return { t: T('Sauvegardé il y a {n} s', { n: s }), c: 'ok' };
    if (s < 3600) return { t: T('Sauvegardé il y a {n} min', { n: Math.round(s / 60) }), c: 'ok' };
    return { t: T('Sauvegardé {w}', { w: Online.when(at) }), c: 'ok' };
  }
  return { S, look, send, check, tick, status, resolve, ask, flag };
})();

/* ---------- branchements ---------- */
{
  const G = Game;
  // envoi réussi (à la main, à la connexion, au choix) : l'état suit
  const push1 = Online.push;
  Online.push = async function (force, ka) {
    const r = await push1.call(this, force, ka);
    if (r && !r.conflict) { Cloud.S.conf = null; Cloud.S.okAt = Date.now(); Cloud.S.err = 0; Cloud.look(); Cloud.S.dirty = false; Cloud.flag(false); }
    return r;
  };
  // partie récupérée : c'est elle la référence (pas de renvoi aussitôt)
  const imp0 = m2Import;
  m2Import = function (g2, got) { imp0(g2, got); Cloud.S.conf = null; Cloud.S.last = null; Cloud.look(); Cloud.S.dirty = false; Cloud.flag(false); };          // eslint-disable-line no-global-assign
  // après une course : tout de suite (l'ancien envoi d'après course, au plus toutes les 2 min, est remplacé)
  G.olAutoPush = function () { Cloud.look(); if (Cloud.S.dirty) { Cloud.S.changedAt = Date.now() - 3000; Cloud.S.sentAt = 0; } };
  // « Mon compte » : la partie différente en ligne est proposée tout de suite
  const ao = M2S.account.open;
  M2S.account.open = function (g2) { if (ao) ao.call(this, g2); if (Cloud.S.conf) { M2.ask = 'conflict'; M2.data.conf = Cloud.S.conf; } };
  const aa = M2S.account.act;
  M2S.account.act = function (g2, k, v, el) {
    if (k === 'auto') { const r = aa.call(this, g2, k, v, el); if (+v) { Cloud.S.err = 0; Cloud.S.retryAt = 0; } return r; }
    return aa.call(this, g2, k, v, el);
  };
  // bandeau de l'accueil : l'état de la sauvegarde sous le pseudo
  const hb = G.homeBar;
  G.homeBar = function () {
    hb.apply(this, arguments);
    const st = Cloud.status(), el = document.querySelector('#hbMe small'); if (!st || !el) return;
    if (el.textContent !== st.t) el.textContent = st.t;
    el.className = st.c ? 'cl ' + st.c : 'cl';
    const me = $('hbMe'); if (me) me.title = st.t;
  };
  // fermeture, appli en arrière-plan, retour
  const hide = () => { Cloud.S.hiddenAt = Date.now(); Cloud.look(); if (Cloud.S.dirty && !Cloud.S.conf && Online.me && Online.me.auto) { Cloud.S.sentAt = 0; Cloud.send(G, 'hide'); } };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') hide();
    else if (Cloud.S.hiddenAt && Date.now() - Cloud.S.hiddenAt > 60000) Cloud.check(G);
  });
  window.addEventListener('pagehide', hide);
  // une fois le jeu lancé : où en est la partie en ligne ? puis un coup d'œil toutes les 3 s (et le bandeau qui vieillit)
  setTimeout(() => { Cloud.look(); Cloud.check(G); }, 2500);
  setInterval(() => { try { Cloud.tick(G); if (G.titleOpen) G.homeBar(); } catch (e) { /* jamais bloquant */ } }, 3000);
  // garder les données du jeu : demandé dès qu'une progression existe, compte ou non (le joueur local est
  // celui que l'éviction du stockage, Safari notamment, menace le plus). Firefox peut afficher une question.
  /* demander au navigateur de ne pas effacer les données du jeu, dès qu'il y a une partie
     locale à protéger. Un refus est dit une seule fois (Chrome refuse souvent selon ses
     propres critères) : exporter reste la vraie copie de secours. */
  const keepData = () => {
    try {
      if (!navigator.storage || !navigator.storage.persist) return;
      navigator.storage.persisted().then((p) => {
        if (p) return;
        return navigator.storage.persist().then((ok) => {
          if (ok) return;
          const dire = () => {
            if (G.race && G.race.state !== 'menu') { setTimeout(dire, 5000); return; }          // jamais en course : trop long à lire en conduisant, et il couvrait la route
            try {
              if (localStorage.getItem('ovalia.persistrefus.v1')) return;
              localStorage.setItem('ovalia.persistrefus.v1', '1');
            } catch (e) { return; }
            if (G.toast) G.toast(T('Le navigateur peut effacer les données du jeu en cas de manque de place : exporte ta partie de temps en temps (Réglages → Partie).'), 5200);
          };
          dire();
        });
      }).catch(() => {});
    } catch (e) { /* rien */ }
  };
  let hasLocal = false; try { hasLocal = !!localStorage.getItem('ovalia.save.v3'); } catch (e) {}
  if (hasLocal || (Online.me && Online.me.acc) || Save.count > 0 || (G.root && G.root.meta && G.root.meta.tuto)) keepData();
  for (const f of ['login', 'signup', 'rescueIn']) { const f0 = Online[f]; Online[f] = async function () { const r = await f0.apply(this, arguments); keepData(); return r; }; }
  // vrais formulaires (gestionnaires de mots de passe) : l'envoi du formulaire ne recharge jamais la page
  document.addEventListener('submit', (e) => { if (e.target && e.target.closest && e.target.closest('#m2')) { e.preventDefault(); const b = e.target.querySelector('[data-m].m2go'); if (b && !M2.busy) G.m2Act(b.dataset.m, '', b); } }, true);
}

Object.assign(I18N.en, {
  'Ta partie a avancé ailleurs': 'Your game moved on elsewhere',
  'Une partie plus récente est en ligne (envoyée {w} depuis un autre appareil) : {l}.': 'A newer game is online (sent {w} from another device): {l}.',
  'Laquelle veux-tu garder ? L\'autre sera remplacée.': 'Which one do you want to keep? The other will be replaced.',
  'REPRENDRE LA PARTIE EN LIGNE': 'TAKE THE ONLINE GAME', 'GARDER CELLE DE CET APPAREIL': 'KEEP THIS DEVICE\'S GAME', 'CHOISIR PLUS TARD': 'DECIDE LATER',
  'Envoi en pause : choisis ta partie dans Mon compte': 'Upload paused: pick your game in My account',
  'Ta partie est en ligne.': 'Your game is online.',
  'Partie différente en ligne · choisir': 'Different game online · choose', 'Envoi automatique coupé': 'Auto upload off',
  'Envoi de la sauvegarde…': 'Uploading save…', 'Pas de réseau · nouvel essai bientôt': 'No network · retrying soon',
  'Sauvegarde dans un instant': 'Saving in a moment', 'Rien d\'envoyé pour l\'instant': 'Nothing uploaded yet',
  'Sauvegardé à l\'instant': 'Saved just now', 'Sauvegardé il y a {n} s': 'Saved {n} s ago', 'Sauvegardé il y a {n} min': 'Saved {n} min ago', 'Sauvegardé {w}': 'Saved {w}',
  'Après chaque changement (jamais pendant que tu roules) et quand tu quittes le jeu': 'After every change (never while driving) and when you leave the game',
  'sauvegarde automatique': 'automatic save',
  'Partie trop grosse pour l\'envoi en ligne · exporte-la depuis Réglages': 'Save too large to upload · export it from Settings',
  'Laquelle veux-tu garder ? L\'autre sera remplacée en ligne ; une copie de la partie de cet appareil est gardée sur l\'appareil avant tout remplacement.': 'Which one do you want to keep? The other will be replaced online; a copy of this device\'s game is kept on the device before any replacement.'
});

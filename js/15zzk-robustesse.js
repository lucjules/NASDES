'use strict';
/* =====================================================================
   refonte R15 · robustesse et mesures
   1. Perte du contexte WebGL (pilote graphique relancé, onglet longtemps en arrière-plan sur téléphone, mémoire de la carte
      graphique épuisée) : la course se met en pause et un message s'affiche. Au retour du contexte, three.js renvoie lui-même à la
      carte graphique tout ce qui vient de la mémoire (géométries, textures dessinées, programmes), mais pas ce que la carte avait
      calculé : ces textures-là sont refaites ici (reflets de base, reflets du ciel, texture des matières), puis le message s'efface.
      Avant : rien n'écoutait la perte ; au retour, les reflets restaient noirs et la piste perdait son grain.
   2. Temps GPU de chaque image, en développement (F3 ou réglage « afficher les images/s ») : requêtes de minutage
      (extension EXT_disjoint_timer_query_webgl2) autour du rendu, affiché à côté des images par seconde. Sans l'extension
      (Safari, beaucoup de téléphones, rendu logiciel) : « GPU — ».
   3. Budgets des niveaux bas (Ultra bas et Bas, voitures au détail 0) : les numéros, logos et autocollants des voitures à plus de 55 m
      de la caméra (40 m en Ultra bas) ne sont pas dessinés (quelques pixels à cette distance) ; un appel de dessin de moins par pièce. Avec 30 voitures,
      ces pièces coûtaient 80 appels sur 150 en Ultra bas. La voiture du joueur garde toujours les siennes.
   4. Budgets des niveaux hauts : ailleurs, dans 15l-ambiance.js (foule 3D coupée en morceaux de 150 m pour les ombres et la vue ;
      cube de reflets d'Hyper Max refait une face par image, sans la foule ni les voitures à plus de 35 m) et 15zf-extras.js
      (traces de pneus en une passe, moins nombreuses aux niveaux bas).
   ===================================================================== */
const GLGuard = (() => {
  let G = null, lost = false, losses = 0;
  const box = () => document.getElementById('glLost');
  function onLost() {
    lost = true; losses++; GpuTime.reset();
    if (G.race && G.race.state !== 'menu' && !G.paused && !G.overlayOpen()) G.setPause(true);          // la course ne continue pas sans image
    const b = box(); if (b) b.hidden = false;
  }
  function onRestored() {
    const R = G.renderer;
    try { Showroom.reset(); Look.regen(G); } catch (e) { console.warn('reflets', e); }          // reflets de base (04d-look.js)
    try { Arbres.regen(); } catch (e) { console.warn('arbres', e); }          // images des arbres (05pa-arbres.js)
    try { Mat.regen(R); } catch (e) { console.warn('matières', e); }          // texture des matières (15zn-matieres.js)
    try { R2.rebuild(G); } catch (e) { console.warn('reflets du ciel', e); }          // reflets du ciel de la manche (15zm-rendu2.js)
    try { Amb.envSync(G); } catch (e) { console.warn('reflets des voitures', e); }          // reflets posés sur la peinture, le vitrage, les flaques ; cube de reflets en Hyper Max (15l-ambiance.js)
    R.shadowMap.needsUpdate = true;
    lost = false; GpuTime.reset();
    const b = box(); if (b) b.hidden = true;
  }
  function install(game) {
    G = game; const cv = G.renderer.domElement;
    cv.addEventListener('webglcontextlost', onLost, false);          // three.js a déjà appelé preventDefault (sans cela, pas de retour)
    cv.addEventListener('webglcontextrestored', onRestored, false);          // après celui de three.js, qui a recréé son état
  }
  return { install, get lost() { return lost; }, get losses() { return losses; } };
})();

const GpuTime = (() => {
  let gl = null, ext = null, cur = null, ms = -1, tried = false;
  const pending = [];
  const want = () => document.body.classList.contains('debug') || document.body.classList.contains('showfps');
  function init(R) { tried = true; try { gl = R.getContext(); ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); } catch (e) { ext = null; } }
  function begin(R) {
    if (!want() || GLGuard.lost || cur) return;
    if (!tried) init(R); if (!ext) return;
    cur = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, cur);
  }
  function end() {
    if (!cur) return; gl.endQuery(ext.TIME_ELAPSED_EXT); pending.push(cur); cur = null;
    while (pending.length) {          // les résultats arrivent une à trois images plus tard
      const q = pending[0]; if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) { const v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; ms = ms < 0 ? v : ms * 0.9 + v * 0.1; }          // mesure faussée (horloge du GPU changée) : on l'ignore
      gl.deleteQuery(q); pending.shift();
    }
    if (pending.length > 8) { for (const q of pending) gl.deleteQuery(q); pending.length = 0; }
  }
  function reset() { cur = null; pending.length = 0; tried = false; gl = ext = null; ms = -1; }          // contexte perdu : les requêtes ne valent plus rien
  const label = () => ' · GPU ' + (ms >= 0 ? (I18N && I18N.lang === 'en' ? ms.toFixed(1) : ms.toFixed(1).replace('.', ',')) + ' ms' : '—');
  return { begin, end, reset, label, get ms() { return ms; }, get available() { return !!ext; } };
})();

const CarFar = (() => {
  let was = false;
  function apply(G, cam) {
    FarBody.apply(G, cam);          // carrosserie allégée (15zzp-ombres.js)
    const on = !(typeof Duo !== 'undefined' && Duo.on) && !(typeof Photo !== 'undefined' && Photo.on);
    if (!on && !was) return; was = on;
    /* niveaux de détail 1 et plus : numéros, logos et autocollants s'effacent aussi au loin, là où ils ne font que quelques pixels
       (avant : jusqu'à 3 appels de dessin par voiture, même à l'autre bout du circuit) */
    const gc = Gfx.conf(G.profile.opt), F = gc.ultra ? 40 : CarLOD.lv <= 0 ? 55 : CarLOD.lv === 1 ? 85 : CarLOD.lv === 2 ? 120 : Look.level >= 4 ? 190 : 150;
    const cx = cam.position.x, cz = cam.position.z, zoom = Math.max(1, 0.625 / Math.tan(Math.max(1, cam.fov) * Math.PI / 360)), FAR2 = F * F * zoom * zoom;          // au téléobjectif (TV, hélico), une voiture loin est grande à l'image : elle garde ses numéros ; Ultra bas : 40 m
    for (const c of G.cars) {
      if (c === G.player || c.absent) continue;          // le joueur : ses numéros dépendent aussi de la vue cockpit (15zb-vehicules.js) ; absente : cachée par les règles
      const d2 = (c.x - cx) * (c.x - cx) + (c.z - cz) * (c.z - cz), vis = !(on && d2 > FAR2), near = !(on && d2 > FAR2 * 0.3);          // sponsors : plus petits que les numéros, effacés avant eux
      for (const m of [c.decals, c.stkMesh]) if (m && m.visible !== vis) m.visible = vis;
      if (c.logoMesh && c.logoMesh.visible !== near) c.logoMesh.visible = near;
    }
  }
  return { apply };
})();

'use strict';
/* =====================================================================
   2c. MIROIR (docs/VERSIONS.md)
   Une version « miroir » ne touche ni au circuit, ni à la conduite, ni aux adversaires : c'est l'image de la course qui est retournée
   (#stage canvas, css/style.css). Tout se calcule comme d'habitude, les stands restent à gauche dans les calculs.
   Ce fichier s'occupe de ce que ce retournement mettrait à l'envers :
     Miroir.face(toile, n)     toile peinte une fois (panneau, écran, numéros) : ses pixels sont retournés ; n colonnes de cases, chacune chez elle
     Miroir.suivi(toile, tx, n) pareil, et elle suit les changements (toiles gardées d'une course à l'autre)
     Miroir.nu(fn)             dessine sans rien retourner (image destinée aux menus)
     Miroir.s                  −1 quand la course du moment est retournée, sinon 1 : commandes, sons, gauche et droite dites ou affichées
   ===================================================================== */
const Miroir = (() => {
  let on = false, nus = 0, dedans = 0; const L = [], F = [];
  /* retourne les pixels d'une toile, case par case */
  function retourne(c, n) {
    const W = c.width, H = c.height; if (!W || !H) return; const t = document.createElement('canvas'); t.width = W; t.height = H; t.getContext('2d').drawImage(c, 0, 0);
    const g = c.getContext('2d'), w = W / (n || 1); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.shadowBlur = 0; g.filter = 'none'; g.clearRect(0, 0, W, H);
    for (let k = 0; k < (n || 1); k++) { g.setTransform(-1, 0, 0, 1, (2 * k + 1) * w, 0); g.drawImage(t, k * w, 0, w, H, k * w, 0, w, H); }
    g.restore();
  }
  /* toile d'un décor lui-même bâti en miroir (salle à l'envers, 05sb-salles.js) : un retournement de plus */
  const sens = (c) => { if (c._mir == null) c._mir = dedans ? 1 : 0; return !!c._mir !== on; };
  function face(c, n) { if (!nus && sens(c)) retourne(c, n); return c; }
  function suivi(c, tx, n) { face(c, n); L.push([new WeakRef(c), new WeakRef(tx), n || 1]); return tx; }
  /* l'image est-elle retournée ? appelé à chaque image (15-game.js) : non au menu et au garage, où l'on ne voit pas la piste */
  function regle(v) {
    v = !!v; if (v === on) return; on = v; document.body.classList.toggle('miroir', on);
    for (let k = L.length - 1; k >= 0; k--) { const c = L[k][0].deref(), t = L[k][1].deref(); if (!c || !t) { L.splice(k, 1); continue; } retourne(c, L[k][2]); t.needsUpdate = true; }
    for (const f of F) f(on);
  }
  return {
    face, suivi, regle, retourne, change: (f) => F.push(f),
    nu(fn) { nus++; try { return fn(); } finally { nus--; } },
    envers(fn) { dedans++; try { return fn(); } finally { dedans--; } },
    /* quatre pneus [avant gauche, avant droit, arrière gauche, arrière droit], tels qu'on les voit : les noms restent, les valeurs changent de côté */
    gd(l) { return this.s > 0 || l.length < 4 ? l : [1, 0, 3, 2].map((k, i) => [l[i][0], ...l[k].slice(1)]); },
    /* dessin dans une toile partagée : −1 s'il faut l'écrire retourné */
    get t() { return on && !nus ? -1 : 1; },
    get on() { return on; },
    get s() { return typeof Track !== 'undefined' && Track.def && Track.def.flip ? -1 : 1; }
  };
})();

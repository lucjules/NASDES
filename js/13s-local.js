'use strict';
/* =====================================================================
   13s. TON LOCAL (refonte F1 25, lot 15 ; docs/LOCAL.md) — logique pure, sans DOM.
   Cinq niveaux : la camionnette et sa tente, le garage loué, l'atelier, l'usine, le siège. Ce n'est pas un compteur de plus : c'est l'usine de
   l'écurie (c.rd.fac, 13i-dev.js) qu'on voit enfin. Un patron l'agrandit ; un pilote sous contrat est chez son écurie, plus ou moins grande selon sa force.
   Les travaux durent des jours : c.rd.fw = { l : jours qui restent, n : durée }. Tant qu'ils durent, la nouvelle place ne sert à rien (Dev.facLv) et on
   voit le chantier. c.rd.fn = 1 : la nouvelle pièce est finie, pas encore visitée.
   Le décor de chaque niveau : 06l-locaux.js. La visite : 15zzzq-local.js.
   ===================================================================== */
const Local = (() => {
  const NOM = ['', 'Camionnette', 'Garage loué', 'Atelier', 'Usine', 'Siège'], DAYS = [0, 0, 5, 8, 12, 16];
  const DIT = ['', 'Une camionnette, une tente et une glacière : tout commence là.', 'Quatre murs à toi, un établi et une étagère pour ta première coupe.', 'Un bureau, une salle de pièces et un camion à tes couleurs.', 'Une soufflerie, un simulateur et une vitrine avec tes voitures.', 'Un hall, un musée, des visiteurs et une terrasse sur la piste d\'essai.'];
  const san = (r, o) => {          // sauvegarde (Dev.san)
    const w = r.fw, I = (v, a, b) => Math.round(clamp(v, a, b)), N = (v) => typeof v === 'number' && isFinite(v); if (w && typeof w === 'object' && N(w.l) && w.l > 0 && o.fac > 0) { const n = N(w.n) ? I(w.n, 1, 60) : 5; o.fw = { l: I(w.l, 1, n), n }; }
    if (r.fn === 1) o.fn = 1; return o;
  };
  /* niveau le plus haut que permet le sport : en karting, l'atelier est ton plus grand local */
  const top = (c) => { const P = Dev.prof(c); return P ? Math.min(5, P.fac + 1) : 1; };
  const lvOf = (c, f) => clamp(f + 1, 1, top(c));
  /* une écurie du plateau a déjà un vrai garage, même la plus petite ; en karting et dans les catégories pour rire, elle vit au paddock */
  function team(c) { const k = CAT[c.cat] || CAT.stock, f = Dev.facLv(c), tent = k.fun || k.id === 'kart', lo = tent ? 1 : k.eco >= 1.3 ? 4 : 3; return tent ? (f >= 2 && !k.fun ? 2 : 1) : clamp(f + 1, lo, 5); }
  const mine = (c) => !!c && Dev.ownFac(c) && Patron.on(c);
  /* niveau visible aujourd'hui (les travaux en cours n'y sont pas encore) */
  const lv = (c) => (!c ? 1 : mine(c) ? lvOf(c, Dev.facLv(c)) : team(c));
  const works = (c) => (mine(c) && c.rd.fw && c.rd.fw.l > 0 ? c.rd.fw : null);
  /* ce que l'agrandissement donnerait : null si tout est déjà fait, ou si un chantier est en cours */
  function next(c) { if (!mine(c) || works(c)) return null; const f = c.rd.fac | 0, P = Dev.prof(c); if (!P || f >= P.fac) return null; const l = lvOf(c, f + 1); return { lv: l, same: l === lvOf(c, f), days: DAYS[l], price: Dev.facPrice(c) }; }
  const start = (c) => { const n = DAYS[lvOf(c, c.rd.fac | 0)] || 5; c.rd.fw = { l: n, n }; delete c.rd.fn; };
  const finish = (c) => { if (!c.rd.fw) return false; delete c.rd.fw; c.rd.fn = 1; return true; };
  /* un jour passe (13o-temps.js) ; vrai : les travaux sont finis ce matin */
  const day = (c) => { const w = works(c); return !!w && --w.l <= 0 && finish(c); };
  /* une nouvelle saison commence, l'écurie est vendue ou change de sport : le chantier de l'hiver est fini */
  const season = (c) => { if (c.rd && c.rd.fw) finish(c); };
  const seen = (c) => { if (!c.rd.fn) return false; delete c.rd.fn; return true; };
  /* ce que le local expose : les coupes gagnées (1 or, 2 argent, 3 bronze : championnats, puis victoires et podiums), les sports courus, le plus récent d'abord */
  function cups(c) { const L = (c.hist || []).filter((h) => h.rank >= 1 && h.rank <= 3).map((h) => h.rank).sort(), s = c.stats || {}, w = Math.min(12, s.wins | 0), p = Math.min(12, Math.max(0, (s.podiums | 0) - (s.wins | 0))); for (let i = 0; i < w; i++) L.push(1); for (let i = 0; i < p; i++) L.push(2 + (i % 2)); return L.slice(0, 24); }
  function sports(c) { const L = [c.cat]; for (const s of ((c.dc && c.dc.seasons) || []).slice().reverse()) if (CAT[s.cat] && !L.includes(s.cat)) L.push(s.cat); return L; }
  const name = (l) => NOM[clamp(l, 1, 5)];
  return { NOM, DIT, DAYS, san, top, lvOf, lv, mine, works, next, start, finish, day, season, seen, name, cups, sports, fresh: (c) => mine(c) && c.rd.fn === 1 };
})();

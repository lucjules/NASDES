'use strict';
/* =====================================================================
   13u. FORMAT DE LA NOUVELLE CARRIÈRE, ET PALMARÈS DES ANCIENNES (docs/SAUVEGARDE.md)
   - Route : le bloc `rt` d'une carrière (route choisie, étape, chemin parcouru, époque et année, lignée des pilotes). Une carrière d'aujourd'hui n'en a
     pas (rt absent) : elle est « ancienne » et continue comme avant, jusqu'à l'arrivée de la nouvelle carrière (phase 3).
   - Palmares : ce qui reste d'une carrière quand elle s'arrête (effacée par le joueur, ou retirée par Save.retireOld). La salle des trophées
     le lit comme une carrière : mêmes noms de champs (hist, dc.seasons, inv.h, parHist, records).
   ===================================================================== */
const _ri = (x, a, b, d) => (typeof x === 'number' && isFinite(x) ? clamp(Math.round(x), a, b) : d), _rs = (x, n) => (typeof x === 'string' ? x.slice(0, n).replace(/[<>"`]/g, '') : ''), _rid = (x) => (typeof x === 'string' && /^[a-z0-9_]{1,16}$/.test(x) ? x : '');
const Route = {
  V: 1,
  /* path : étapes finies, [catégorie, saison, place] ; line : les pilotes de la famille, du premier à celui d'aujourd'hui (passage de relais) */
  san(r) {
    if (!r || typeof r !== 'object' || !_rid(r.road)) return null;
    return { v: Route.V, road: _rid(r.road), step: _ri(r.step, 0, 40, 0), era: _rid(r.era), year: _ri(r.year, 1900, 2200, 0),
      path: (Array.isArray(r.path) ? r.path : []).slice(-60).filter((p) => Array.isArray(p) && CAT[p[0]]).map((p) => [p[0], _ri(p[1], 1, 999, 1), _ri(p[2], 0, 99, 0)]),
      line: (Array.isArray(r.line) ? r.line : []).slice(-12).filter((p) => p && typeof p === 'object').map((p) => ({ name: _rs(p.name, 24), num: _ri(p.num, 0, 99, 24), from: _ri(p.from, 1900, 2200, 0), to: _ri(p.to, 0, 2200, 0), seasons: _ri(p.seasons, 0, 999, 0), wins: _ri(p.wins, 0, 9999, 0), titles: _ri(p.titles, 0, 999, 0) })) };
  },
  /* une carrière d'avant la nouvelle */
  old: (c) => !!c && !c.rt
};
const Palmares = {
  MAX: 60,
  /* y a-t-il quelque chose à garder ? */
  worth: (c) => !!c && !!c.started && ((c.hist || []).length > 0 || (c.totals && (c.totals.wins > 0 || c.totals.podiums > 0)) || ((c.inv && c.inv.h) || []).some((x) => (x.m || x.r) >= 1 && (x.m || x.r) <= 3)),
  of(c, why) { return Palmares.one({ id: c.id, driver: { name: Career2.ownName(c) }, cat: c.cat, season: c.season, created: c.created, end: Date.now(), why: why || 'del', totals: c.totals, hist: c.hist, dc: { seasons: (c.dc && c.dc.seasons) || [] }, inv: { h: (c.inv && c.inv.h) || [] }, parHist: c.parHist || [], records: c.records }); },
  one(d) {
    if (!d || typeof d !== 'object' || !CAT[d.cat] || !/^[a-z0-9]{4,24}$/.test(d.id || '')) return null;
    const A = (x, n) => (Array.isArray(x) ? x : []).slice(-n).filter((y) => y && typeof y === 'object'), t = d.totals || {}, o = { id: d.id, driver: { name: _rs(d.driver && d.driver.name, 24) || 'Pilote' }, cat: d.cat, season: _ri(d.season, 1, 999, 1), created: _ri(d.created, 0, 1e14, 0), end: _ri(d.end, 0, 1e14, 0), why: d.why === 'new' ? 'new' : 'del', totals: {} };
    for (const k of ['races', 'wins', 'podiums', 'titles']) o.totals[k] = _ri(t[k], 0, 1e6, 0);
    o.hist = A(d.hist, 60).map((h) => ({ season: _ri(h.season, 1, 999, 1), div: _ri(h.div, 0, CFG.career.divs.length - 1, 0), rank: _ri(h.rank, 1, 99, 1), pts: _ri(h.pts, 0, 99999, 0) }));
    o.dc = { seasons: A(d.dc && d.dc.seasons, 60).filter((s) => CAT[s.cat]).map((s) => ({ season: _ri(s.season, 1, 999, 1), cat: s.cat, wins: _ri(s.wins, 0, 99, 0) })) };
    o.inv = { h: A(d.inv && d.inv.h, 60).filter((x) => typeof EPREUVE !== 'undefined' && EPREUVE[x.id]).map((x) => { const q = { id: x.id, s: _ri(x.s, 1, 999, 1), r: _ri(x.r, 0, 99, 0) }; if (x.m && EPREUVE[x.id].mini) q.m = _ri(x.m, 1, 99, 1); return q; }) };
    o.parHist = A(d.parHist, 60).filter((p) => CAT[p.cat]).map((p) => ({ s: _ri(p.s, 1, 999, 1), cat: p.cat, rank: _ri(p.rank, 0, 99, 0) }));
    o.records = {}; if (d.records && typeof d.records === 'object') for (const k of Object.keys(d.records).slice(0, 400)) { const r = d.records[k]; if (TRACKS[k] && r && r.you && r.t > 5 && r.t < 900) o.records[k] = { t: Math.round(r.t * 1000) / 1000, you: true, season: _ri(r.season, 1, 999, 1) }; }
    return o;
  },
  san(L) { const seen = {}; return (Array.isArray(L) ? L : []).slice(0, 200).map(Palmares.one).filter((p) => p && !seen[p.id] && (seen[p.id] = 1)).slice(0, Palmares.MAX); },
  avis: () => T('Une toute nouvelle carrière arrive dans une prochaine grande mise à jour. Ce jour-là, les carrières d\'aujourd\'hui s\'arrêteront. Ton palmarès, tes trophées, tes records et tes livrées resteront.')
};

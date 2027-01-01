'use strict';
/* =====================================================================
   9q. LE TEMPS QUI PASSE — logique pure, sans DOM (détail : docs/CARRIERE.md, « Les jours »).
   Entre deux courses, les jours passent : le joueur appuie sur « Avancer » (15zzzm-jours.js) et ça s'arrête quand quelque chose
   arrive : une pièce prête ou décevante, un sponsor, une conférence de presse, une journée libre, le week-end de course.
   La sauvegarde ne garde que le numéro du jour dans la saison : c.t = { s : saison, d : jour, a : manche dont la journée libre est passée }.
   Une course lancée avant l'heure (simulation, bancs, histoire) fait passer d'un coup les jours qui restent (toRace).
   ===================================================================== */
const Temps = (() => {
  const FIRST = 10, BASE = Date.UTC(2026, 2, 5), DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];          // première course : le dimanche 15 mars
  const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const gap = (c) => clamp(Math.floor(36 / Math.max(1, Career.races(c))), 1, 4) * 7;          // jours entre deux courses : une saison tient en neuf mois
  const get = (c) => { if (!c.t || c.t.s !== c.season) c.t = { s: c.season, d: 0, a: 0 }; return c.t; };
  const raceDay = (c, r) => FIRST + r * gap(c);
  const begun = (c) => !!(c.wk && c.wk.s === c.season && c.wk.r === c.round && c.wk.done && c.wk.done.length);          // week-end commencé
  /* jours avant la prochaine course ; 0 : le week-end est là */
  const left = (c) => (!c || !c.started || c.summary || c.round >= Career.races(c) || begun(c) ? 0 : Math.max(0, raceDay(c, c.round) - get(c).d));
  const date = (d, season) => { const y = 2026 + Math.max(0, (season | 0) - 1), mar15 = Date.UTC(y, 2, 15), dow = new Date(mar15).getUTCDay(), firstSun = mar15 + ((7 - dow) % 7) * 864e5; return new Date(firstSun - FIRST * 864e5 + d * 864e5); };          /* première course : premier dimanche à partir du 15 mars, chaque année (C20) */          // volet C : l'année avance avec les saisons (2026, 2027…) au lieu de rester figée
  /* « mar. 17 mars » ; long : « mardi 17 mars » */
  function label(d, long, season) { const x = date(d, season), w = T(DAYS[x.getUTCDay()]), n = x.getUTCDate(), m = T(MONTHS[x.getUTCMonth()]), y = long ? ' ' + x.getUTCFullYear() : ''; return I18N.lang === 'en' ? (long ? w : w.slice(0, 3)) + ' ' + n + ' ' + m + y : (long ? w : w.slice(0, 3) + '.') + ' ' + n + ' ' + m + y; }
  const dateOf = (d, season) => date(d, season).getTime(), today = (c, long) => label(get(c).d, long, c.season), endOf = (c, p) => label(get(c).d + p.l, false, c.season);

  /* ---------- la journée libre : une par course, à peu près à mi-chemin ; le pilote choisit ce qu'il en fait ---------- */
  const freeDay = (c) => raceDay(c, c.round) - Math.max(3, Math.round(gap(c) * 0.45));
  const free = (c) => !c.storyKey && !c.mgr && !(c.ez && c.season === 1 && c.round === 0) && left(c) > 0 && get(c).d === freeDay(c) && get(c).a !== c.round + 1;
  const promo = (c) => Argent.round((Patron.on(c) ? Patron.W(c) * 0.05 : Argent.ref(c) * 0.02) * Argent.durK(c) * (get(c).lf === 'spon' ? 0.4 : get(c).lf2 === 'spon' ? 0.7 : 1));          /* C13 : lassitude sur deux manches, alterner ne réinitialise plus */          /* suit la durée, lassitude si sponsor deux fois de suite (C8, C15) */          // volet C : la journée sponsor rapporte, sans valoir un demi-salaire
  function choices(c) {
    return [
      { id: 'spon', name: 'Journée avec le sponsor', fx: '+' + fmtMoney(promo(c)) },
      { id: 'work', name: 'Journée à l\'atelier', fx: Dev.jobs(c).length ? T('toutes les améliorations avancent de {n} jours', { n: 2 }) : Dev.pts(c) ? T('+{n} pièces à dépenser', { n: 3 }) : '+' + fmtMoney(Argent.round(promo(c) / 2)) },
      { id: 'fans', name: 'Rencontre avec les fans', fx: T('ta popularité monte') }
    ];
  }
  function choose(c, id) {
    if (!free(c)) return false; get(c).a = c.round + 1; get(c).lf2 = get(c).lf; get(c).lf = id;
    if (id === 'spon') { const n = promo(c); c.money += n; Inter.book(c, 'spon', n); }
    else if (id === 'work') {
      if (Dev.jobs(c).length) for (const p of Dev.jobs(c)) p.l = Math.max(1, p.l - 2);
      else if (Dev.pts(c)) Pilote.dcOf(c).dev.pts += 3; else { const n = Argent.round(promo(c) / 2); c.money += n; Inter.book(c, 'spon', n); }
    } else if (id === 'fans') { Career2.addFans(c, { pct: 0.02, add: 100 });          /* compteur unique : pas de second ajout patron (C10 v3) */ }
    return true;
  }

  /* un jour passe ; renvoie ce qui arrive : { k: 'ok' | 'fail' (pièce), 'local' (travaux finis), 'spon', 'press', 'free', 'inv' (lettre), 'evt' (jour d'épreuve), 'race' } */
  function step(c) {
    if (left(c) <= 0) return []; const t = get(c), out = []; t.d++;
    for (const e of Dev.day(c)) out.push(e);
    if (Local.day(c)) out.push({ k: 'local' });          // le chantier est fini (13s-local.js)
    if (out.length || t.d === 1) Career4.manage(c);          // l'écurie enchaîne si le pilote lui laisse la gestion
    if (c.round === 0 && t.d === 2 && c.sponsorOffers.length && !c.storyKey) out.push({ k: 'spon' });
    if (left(c) === 2 && Career4.pressDue(c)) out.push({ k: 'press' });
    if (free(c)) out.push({ k: 'free' });
    for (const e of Epreuves.step(c)) out.push(e);          // épreuves sur invitation : une lettre, ou le jour de la course (13p-epreuves.js)
    if (left(c) === 0) out.push({ k: 'race' });
    return out;
  }
  /* jusqu'à la course, d'un trait */
  function toRace(c) { const out = []; for (let i = 0; i < 400 && left(c) > 0; i++) for (const e of step(c)) if (e.k === 'ok' || e.k === 'fail') out.push(e); return out; }

  /* sauvegarde. Une carrière d'avant le calendrier : au week-end de course s'il est commencé, sinon au lendemain de la dernière course */
  function san(t, o) {
    const I = (v, b) => (typeof v === 'number' && isFinite(v) ? Math.round(clamp(v, 0, b)) : 0);
    if (t && typeof t === 'object') return { s: Math.max(1, I(t.s, 999)), d: I(t.d, 999), a: I(t.a, 99), lf: ['spon', 'work', 'fans'].includes(t.lf) ? t.lf : '', lf2: ['spon', 'work', 'fans'].includes(t.lf2) ? t.lf2 : '' };
    return o.started ? { s: o.season, d: begun(o) || o.storyKey ? raceDay(o, o.round) : o.round > 0 ? raceDay(o, o.round - 1) : 0, a: 0 } : null;
  }
  return { gap, get, raceDay, dateOf, left, label, today, endOf, free, freeDay, choices, choose, step, toRace, san };
})();

'use strict';
/* =====================================================================
   LES JOURS QUI DÉFILENT (interface ; la logique est dans 13o-temps.js)
   Page « Course » d'une carrière, tant que le jour de la course n'est pas là : une bande de jours, et le gros bouton AVANCER.
   Un appui lance les jours, un autre les arrête ; ils s'arrêtent tout seuls quand quelque chose arrive. Le jour de la course,
   la même page devient celle du week-end (15j-career3.js).
   ===================================================================== */
(() => {
  const G = Game, STEP = 170;          // un jour toutes les 170 ms : deux semaines en deux secondes et demie
  const chip = (a, t, on) => '<div class="chip' + (on ? ' on' : '') + '" data-hx="' + a + '" role="button">' + t + '</div>';
  Object.assign(G, {
    dayEv: [], dayT: 0,
    /* bande des jours : hier, aujourd'hui, la suite ; les pièces attendues et la course y sont marquées */
    daysHtml(cr) {
      const d = Temps.get(cr).d, race = Temps.raceDay(cr, cr.round), J = Dev.jobs(cr), ev = Epreuves.can(cr) && Epreuves.list(cr).find((e) => (e.st === 'yes' || e.st === 'ask') && Epreuves.day(cr, e) >= d), evd = ev ? Epreuves.day(cr, ev) : -9, due = {}; for (const p of J) due[d + p.l] = (due[d + p.l] || 0) + 1;
      let h = ''; for (let i = -1; i < 13; i++) {
        const x = d + i, n = due[x], t = Temps.label(x, false, cr.season).split(' '), free = x === Temps.freeDay(cr) && x >= d && cr.t.a !== cr.round + 1 && !(cr.ez && cr.season === 1 && cr.round === 0) && !cr.storyKey && !cr.mgr;
        h += '<div class="hday' + (i < 0 ? ' past' : i === 0 ? ' now' : '') + (x === race ? ' race' : x === evd ? ' evt' : '') + '"><small>' + (i === 0 ? T('auj.') : t[0]) + '</small><b>' + t[1] + '</b><i>' + (x === race ? T('course') : x === evd ? T('épreuve') : n && i >= 0 ? (n > 1 ? T('{n} améliorations', { n }) : T('amélioration')) : free ? T('libre') : '') + '</i></div>';
      }
      return h;
    },
    /* à gauche de la page : ce qui vient d'arriver, et la journée libre à remplir */
    daysNews(cr) {
      let h = '<div class="hnews">' + this.invCards(cr) + this.hivCards(cr) + this.cupCard(cr);
      if (Temps.free(cr)) h += '<div class="hnew free"><b>' + T('Journée libre : que fais-tu ?') + '</b><div class="hfree">' + Temps.choices(cr).map((x) => '<div class="chip" data-hx="free:' + x.id + '" role="button"><b>' + T(x.name) + '</b><small>' + escH(x.fx) + '</small></div>').join('') + '</div></div>';
      for (const e of this.dayEv) h += this.dayCard(cr, e);
      return h;
    },
    dayCard(cr, e) {
      if (e.k === 'ok') return '<div class="hnew ok"><b>' + T('Amélioration montée : {p}', { p: escH(e.name) }) + '</b><span>' + escH(e.fx.join(' · ')) + '</span>' + chip('go:car:car', T('Choisir la suivante ▸')) + '</div>';
      if (e.k === 'fail') { const p = Dev.job(cr, e.d); return p ? '<div class="hnew bad"><b>' + T('Amélioration décevante : {p}', { p: escH(e.name) }) + '</b><span>' + T('Elle repart à l\'atelier : prête le {d}.', { d: Temps.endOf(cr, p) }) + '</span>' + (Dev.canRush(cr, p) ? chip('dv:rush:' + e.d, T('Réparer en 2 jours') + ' · ' + fmtMoney(Dev.rushPrice(cr, p))) : '') + '</div>' : ''; }
      if (e.k === 'local') return '<div class="hnew ok"><b>' + T('Travaux finis : {l}', { l: T(Local.name(Local.lv(cr))) }) + '</b><span>' + T('Tout est prêt, il n\'attend que toi.') + '</span>' + chip('go:money:contract', T('Visiter ▸'), true) + '</div>';
      if (e.k === 'spon' && cr.sponsorOffers.length) return '<div class="hnew"><b>' + T('Des sponsors te font une offre') + '</b><span>' + T('Un seul pour la saison : compare les objectifs.') + '</span>' + chip('go:money:sponsor', T('Voir les offres ▸'), true) + '</div>';
      return '';
    },
    /* les jours défilent ou s'arrêtent */
    daysGo() {
      if (this.dayT) { this.daysStop(); return; }
      const cr = this.career; if (Temps.free(cr)) Temps.get(cr).a = cr.round + 1;          // on avance sans rien choisir : la journée libre est du repos
      this.dayEv = []; $('hub').classList.add('roll'); this.daysStep(); if (this.dayEv.length === 0 && Temps.left(cr) > 0) this.dayT = setInterval(() => this.daysStep(), STEP); this.daysBtn();
    },
    daysStep() {
      const cr = this.career; if (!this.hubOpen || !cr || this.mode !== 'career' || this.overHub()) { this.daysStop(); return; }
      const L = Temps.step(cr), race = Temps.left(cr) <= 0; this.dayEv = L.filter((e) => e.k !== 'race');
      if (L.length || race) {
        this.daysStop(); this.applyUpgrades(this.player); this.persist(); this.renderHub(); $('hubBody').scrollTop = 0;
        Sound.chime();
        if (race) { this.dayEv = []; const done = L.filter((e) => e.k === 'ok').map((e) => e.name); this.toast(T('Jour de course') + (done.length ? ' · ' + T('Amélioration montée : {p}', { p: done.join(', ') }) : ''), 2200); }
      } else { $('hubDays').innerHTML = this.daysHtml(cr); if (this.hubTab === 'home') { $('hubCard').innerHTML = this.hubCardHtml(); $('hubBody').innerHTML = this.hubHomeHtml(); } }
    },
    daysStop() {
      if (this.dayT) { clearInterval(this.dayT); this.dayT = 0; this.persist(); } $('hub').classList.remove('roll'); this.daysBtn();
    },
    daysBtn() { if (this.hubOpen && this.career && Temps.left(this.career) > 0) $('hubGo').firstChild.textContent = T(this.dayT ? 'ARRÊTER' : Epreuves.today(this.career) ? 'COURIR L\'ÉPREUVE' : 'AVANCER') + ' '; },
    daysChoose(id) {
      const cr = this.career, x = Temps.choices(cr).find((q) => q.id === id); if (!x || !Temps.choose(cr, id)) return;
      this.toast(T(x.name) + ' : ' + x.fx, 2000); Sound.chime(); this.dayEv = []; this.persist(); this.renderHub();
    }
  });
})();

Object.assign(I18N.en, {
  'AVANCER': 'ADVANCE', 'ARRÊTER': 'STOP', 'VOITURE': 'CAR', 'auj.': 'today', 'course': 'race', 'amélioration': 'upgrade', '{n} améliorations': '{n} upgrades', 'libre': 'free', 'demain': 'tomorrow', 'dans {n} jours': 'in {n} days', '{n} jour': '{n} day', '{n} jours': '{n} days',
  'dimanche': 'Sunday', 'lundi': 'Monday', 'mardi': 'Tuesday', 'mercredi': 'Wednesday', 'jeudi': 'Thursday', 'vendredi': 'Friday', 'samedi': 'Saturday',
  'janvier': 'January', 'février': 'February', 'mars': 'March', 'avril': 'April', 'mai': 'May', 'juin': 'June', 'juillet': 'July', 'août': 'August', 'septembre': 'September', 'octobre': 'October', 'novembre': 'November', 'décembre': 'December',
  'Journée libre : que fais-tu ?': 'Free day: what will you do?', 'Journée avec le sponsor': 'Day with the sponsor', 'Journée à l\'atelier': 'Day at the workshop', 'Rencontre avec les fans': 'Meet the fans', 'ta popularité monte': 'your popularity grows', 'toutes les améliorations avancent de {n} jours': 'every upgrade moves forward {n} days', '+{n} pièces à dépenser': '+{n} tokens to spend',
  'Amélioration montée : {p}': 'Upgrade fitted: {p}', 'Choisir la suivante ▸': 'Pick the next one ▸', 'Amélioration décevante : {p}': 'Disappointing upgrade: {p}', 'Elle repart à l\'atelier : prête le {d}.': 'Back to the workshop: ready on {d}.', 'Des sponsors te font une offre': 'Sponsors are making you an offer', 'Un seul pour la saison : compare les objectifs.': 'Only one for the season: compare the targets.',
  'CE QUI SE JOUE': 'WHAT IS AT STAKE', '{a} – {b} en course': '{a} – {b} in races', 'amélioration prête': 'upgrade ready', 'journée libre': 'free day', 'dans {n} j': 'in {n} d',
  'Jour de course': 'Race day', 'La voiture': 'The car', 'Aucune amélioration en préparation': 'No upgrade in progress', '+{n} autre': '+{n} more', '+{n} autres': '+{n} more', 'Tes relations': 'Your relationships',
  'tour {l} ({c})': 'lap {l} ({c})', 'Pour l\'instant : {b} ({t}, prime {m}). Signer une offre le remplace.': 'For now: {b} ({t}, bonus {m}). Signing an offer replaces it.', 'Si tu rentres maintenant': 'If you pit now'
});

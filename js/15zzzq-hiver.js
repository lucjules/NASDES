'use strict';
/* =====================================================================
   15zzzq. LE KART DANS LA CARRIÈRE (docs/SALLES.md, « Dans ta carrière »)
   - La mini-course : avant toute saison, Odile fait courir les débutants aux Tilleuls en mini-kart. Trois tours, sept karts, rien à perdre.
     Elle tient entre deux scènes du récit (pro_b et pro_c, 13h-recit.js) : la scène d'après sait qui de toi ou de Téo est arrivé devant.
   - Les soirées d'hiver : entre deux saisons, trois soirées facultatives en salle (15zzzk-soiree.js), une salle à chaque fois, un peu d'argent.
   - Le recruteur : bats le record d'une salle pendant une soirée d'hiver, et quelqu'un au comptoir note ton nom.
   Rangé dans career.inv (13p-epreuves.js, san) : mini (0 à courir, 1 à 98 la place, 99 refusée ou abandonnée) et hv { s: saison, r: [places] }.
   ===================================================================== */
EPREUVE.mini = { id: 'mini', name: 'La mini-course des Tilleuls', when: 'Avant la première saison', col: '#8bd450', ico: 'helm', cats: [['kart', 'kmini']], tracks: ['kart2'], skies: ['day'], lv: 0, mo: [], start: 'grid', field: 7, weather: 0, laps: 3, teo: 1, dur: false,          // hors de la liste EPREUVES : jamais tirée au sort
  txt: 'Sept débutants, sept petits karts bridés à 50 km/h et un fanion au bout d\'une tige. Ici, tout le monde part à égalité.', rule: 'En mini-kart, chaque coup de frein se paie jusqu\'au virage suivant : lève le pied, ne freine presque pas.' };

const Hiver = (() => {
  const N = 3, PAY = [0, 0.03, 0.02, 0.014, 0.01];
  /* la mini-course est à courir : carrière de kart qui commence, scène pro_b jouée */
  const miniDue = (c) => !!(c && c.started && !c.storyKey && !c.mgr && c.season === 1 && c.round === 0 && CAT[c.cat] && CAT[c.cat].disc === 'kart' && !Epreuves.get(c).mini && Temps.left(c) > 0);
  const miniEntry = (c) => ({ id: 'mini', rs: [0], st: 'yes', cat: 0, min: 3, mini: 0, k: 0, p: 0, g: 0, pts: {}, res: [], seed: 1 + (c.seed >>> 3) % 99991 });
  /* les trois soirées de l'hiver : avant la première course, à partir de la deuxième saison ; les six salles tournent d'un hiver à l'autre */
  const can = (c) => !!(c && Epreuves.can(c) && c.season >= 2 && c.round === 0 && Temps.left(c) > 0);
  const get = (c) => { const I = Epreuves.get(c); if (!I.hv || I.hv.s !== c.season) I.hv = { s: c.season, r: [] }; return I.hv; };
  const halls = (c) => [0, 1, 2].map((i) => SALLES[((c.season - 2) * N + i + (c.seed >>> 2)) % SALLES.length]);
  const prize = (c, rank) => Argent.round((Patron.on(c) ? Patron.W(c) * 2.5 : Argent.ref(c)) * (rank > 0 ? PAY[rank] || 0.007 : 0.003));
  /* fin d'une soirée d'hiver (Game.soirSettle) : ce qu'elle rapporte */
  function settle(c, i, rank) {
    const H = get(c); if (H.r[i] != null) return null; H.r[i] = rank || 99; const m = prize(c, rank); Inter.book(c, 'inv', m); c.money += m; Career2.addFans(c, { add: rank === 1 ? 120 : 40 }); return { m, n: H.r.filter((x) => x != null).length };
  }
  /* un record de salle tombe pendant l'hiver : une offre en fin de saison ; pour un patron, un chèque */
  function recruteur(c) {
    const up = Patron.on(c) ? null : Pilote.nextCat(c.cat, c); if (up && CAT[up] && !CAT[up].fun) { Epreuves.get(c).ct[up] = c.season; return T('Un recruteur était au comptoir. Il a noté ton nom : offre en {c} en fin de saison.', { c: T(CAT[up].name) }); }
    const m = prize(c, 1); Inter.book(c, 'inv', m); c.money += m; return T('Le patron de la salle affiche ta photo et te signe un chèque : +{m}', { m: fmtMoney(m) });
  }
  return { N, miniDue, miniEntry, can, get, halls, prize, settle, recruteur };
})();

Object.assign(Game, {
  /* à gauche de la page « Course », avant la première course de la saison */
  hivCards(cr) {
    const chip = (a, t, c) => '<div class="chip' + (c || '') + '" data-hx="hiv:' + a + '" role="button">' + t + '</div>', ev = EPREUVE.mini; let h = '';
    if (Hiver.miniDue(cr)) h += '<div class="hnew evcard lettre" style="--ev:' + ev.col + '">' + evIcon(ev.ico) + '<small>' + T('Mini-kart') + ' · ' + T(ev.when) + '</small><b>' + T(ev.name) + '</b><span class="evtxt">' + T(ev.txt) + '</span><span class="evrule">' + T(ev.rule) + '</span><div class="evans">' + chip('mini', T('Courir : trois tours'), ' evgo') + chip('minino', T('Non merci')) + '</div></div>';
    if (Hiver.can(cr)) {
      const H = Hiver.get(cr), L = Hiver.halls(cr), left = L.some((t, i) => H.r[i] == null);
      h += '<div class="hnew evcard hiv" style="--ev:#7fd6ff">' + evIcon('flake') + '<small>' + T('Entre deux saisons') + '</small><b>' + T('Les soirées d\'hiver') + '</b><span class="evtxt">' + T(left ? 'Trois soirées en kart de location, une salle à chaque fois : essais, deux manches, finale. Viens ou ne viens pas.' : 'L\'hiver est fini, les salles rouvrent l\'année prochaine.') + '</span>' +
        '<div class="evans">' + L.map((t, i) => (H.r[i] != null ? '<div class="chip on">' + escH(T(TRACKS[t].name)) + '<small>' + (H.r[i] < 99 ? ord(H.r[i]) : T('Abandon')) + '</small></div>' : chip('go' + i, escH(T(TRACKS[t].name)) + '<small>' + T('record : {t}', { t: fmtTime(Soiree.record(t).t) }) + '</small>', ' evgo'))).join('') + '</div>' +
        (left ? '<span class="evwin">' + escH(T('À gagner : {m}. Bats le record d\'une salle, et on parlera de toi.', { m: fmtMoney(Hiver.prize(cr, 1)) })) + '</span>' : '') + '</div>';
    }
    return h;
  },
  hivAct(v) {
    const cr = this.career;
    if (v === 'mini') { if (Hiver.miniDue(cr)) this.invGo(Hiver.miniEntry(cr), false); return; }
    if (v === 'minino') { Epreuves.get(cr).mini = 99; this.persist(); this.enterHub(); return; }          // enterHub : la scène suivante du récit se joue
    const i = +v.slice(2); if (!Hiver.can(cr) || Hiver.get(cr).r[i] != null) return;
    this.persist(); this.daysStop(); this.hideHub(); $('results').classList.remove('on');
    this.soir = null; this.soirGo(false, { i, track: Hiver.halls(cr)[i], skill: cr.skill, cfg: { phys: cr.phys, assist: cr.aids.assist, brakeA: cr.aids.brakeA, autogas: cr.aids.autogas, hint: cr.aids.hint, sky: ['dusk', 'night', 'grey'][i], weather: 1 } });
  },
  /* arrivée de la mini-course (Game.invSettle) */
  miniSettle(rank) {
    const cr = this.root.career, p = this.player, teo = this.cars[HIST_TEO], I = Epreuves.get(cr); if (I.mini) return;
    I.mini = rank || 98; const beat = rank > 0 && !!teo && !teo.absent && (teo.out || invPos(p) < invPos(teo)); this.report.inv.beat = beat;
    if (cr.rc && cr.rc.flags) { if (beat) cr.rc.flags.p_beat = 1; else delete cr.rc.flags.p_beat; } Career2.addFans(cr, { add: beat ? 60 : 25 }); this.persist();
  }
});

Object.assign(I18N.en, {
  'La Grande Serre': 'The Great Greenhouse', 'Le Hangar Ouvert': 'The Open Hangar', 'Commandant Brisard': 'Captain Brisard',
  'En salle : la pluie tape sur le toit, la piste reste sèche': 'Indoors: rain drums on the roof, the track stays dry', 'La moitié du tour est dehors : s\'il pleut, elle est mouillée et le reste est sec': 'Half the lap is outside: if it rains, that half is wet and the rest is dry',
  'Mini-kart': 'Mini kart', 'Première course': 'First race', 'Le kart des débuts : 50 km/h, un petit moteur et rien pour rattraper la vitesse perdue. Qui freine a déjà perdu.': 'The beginner\'s kart: 50 km/h, a small engine and nothing to win back lost speed. Brake and you\'ve already lost.',
  'Petit châssis, moteur de tondeuse à lanceur, fanion au bout d\'une tige.': 'Small frame, pull-start lawnmower engine, pennant on a pole.',
  'Kart d\'endurance': 'Endurance kart', 'Dehors et en salle': 'Outdoors and indoors', 'Deux moteurs, 270 kg et un carénage plein : il plonge au freinage, pousse sans broncher et ne s\'arrête jamais. On se le passe de pilote en pilote.': 'Two engines, 270 kg and full bodywork: it dives under braking, pushes without flinching and never stops. It is handed from driver to driver.',
  'Deux moteurs quatre temps, carénage tout autour, phares pour la nuit.': 'Two four-stroke engines, bodywork all around, headlights for the night.',
  'La mini-course des Tilleuls': 'The Lime Trees mini race', 'Avant la première saison': 'Before the first season', 'Sept débutants, sept petits karts bridés à 50 km/h et un fanion au bout d\'une tige. Ici, tout le monde part à égalité.': 'Seven beginners, seven little karts limited to 50 km/h and a pennant on a pole. Here, everyone starts equal.',
  'En mini-kart, chaque coup de frein se paie jusqu\'au virage suivant : lève le pied, ne freine presque pas.': 'In a mini kart, you pay for every touch of the brakes until the next corner: lift off, hardly brake at all.', 'Courir : trois tours': 'Race: three laps',
  'Entre deux saisons': 'Between seasons', 'Les soirées d\'hiver': 'Winter evenings', 'Trois soirées en kart de location, une salle à chaque fois : essais, deux manches, finale. Viens ou ne viens pas.': 'Three evenings in rental karts, a different hall each time: practice, two heats, a final. Come or don\'t.', 'L\'hiver est fini, les salles rouvrent l\'année prochaine.': 'Winter is over, the halls reopen next year.',
  'record : {t}': 'record: {t}', 'À gagner : {m}. Bats le record d\'une salle, et on parlera de toi.': 'To win: {m}. Beat a hall record and people will talk about you.', 'Un recruteur était au comptoir. Il a noté ton nom : offre en {c} en fin de saison.': 'A scout was at the counter. He wrote down your name: an offer in {c} at the end of the season.', 'Le patron de la salle affiche ta photo et te signe un chèque : +{m}': 'The hall owner puts up your photo and writes you a cheque: +{m}',
  'Prix de la soirée': 'Evening prize', 'Tu as fini devant Téo. Il cherche encore pourquoi.': 'You finished ahead of Téo. He is still wondering why.', 'Téo a fini devant toi. Il te l\'a fait remarquer.': 'Téo finished ahead of you. He made sure you noticed.',
  'relais au tour {n}': 'relay on lap {n}', 'Dernier tour de ton relais : {n} t\'attend sur la ligne': 'Last lap of your stint: {n} is waiting at the line', 'À toi dans un instant : reprends le volant à la ligne': 'You\'re up in a moment: take the wheel at the line',
  'La Nuit des Deux Étages': 'The Night of Two Floors', 'Deux heures, en équipe de trois': 'Two hours, in teams of three', 'Le parking ferme à neuf heures. À neuf heures cinq, on débâche les karts. Il nous manque un troisième pilote, et tu sais tourner à plat comme en pente.': 'The car park closes at nine. At five past, the covers come off the karts. We are short of a third driver, and you can handle the flat and the ramps.',
  'Deux heures en accéléré, quatre relais lancés : tu pars, tes deux coéquipiers tiennent le milieu, tu finis. Regarde au-dessus de toi : c\'est peut-être le premier.': 'Two hours at high speed, four flying relays: you start, your two teammates hold the middle, you finish. Look above you: that might be the leader.', 'Les trois salles de nuit': 'The three night halls', 'Coupe des Deux Étages': 'Two Floors Cup', 'Deux étages': 'Two floors'
});

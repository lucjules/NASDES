#!/usr/bin/env node
'use strict';
/* Tous les bancs qui rendent un verdict, lancés par groupes (audit 8, lot I). La même commande sert sur ta machine et sur GitHub
   (.github/workflows/bancs.yml), qui répartit tous les bancs sur 10 machines au plus (6 pour une branche).
   - chaque banc tourne dans son processus, avec un temps limite ; ses sorties vont dans <out>/<banc>.txt, ses captures dans <out>/captures/<banc>/ ;
   - un banc échoue si son code de sortie n'est pas 0, s'il dépasse son temps, ou s'il écrit une ligne « ÉCHEC » ;
   - les bancs sensibles à la charge (seul: 1) passent après les autres, un par un ;
   - une ligne « NON JUGÉ » (mesure de fluidité ou de temps réel sur une machine trop lente) n'est pas un échec, mais elle est écrite dans le bilan ; pareil pour un chargement de page relancé ;
   - --essais=2 : un banc en échec est relancé une fois ; s'il passe, c'est écrit dans le bilan (« au 2e essai »), pas caché.
   Usage : node tools/harness/tout.js [--groupes=base,course] [--bancs=nav,son] [--long] [--modifies[=ref]] [--tranche=i/n] [--par=3] [--essais=1] [--temps=1] [--out=dossier] [--liste]
     --temps=3 : temps limites triplés (machine lente) ; --long ajoute les bancs longs (une heure de course, toutes les tricheries, histoire complète…) ; --liste montre le programme sans rien lancer.
   Écrit <out>/bilan.md (et le résumé de la page GitHub quand il tourne là-bas). Code de sortie 1 s'il y a un échec. */
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const arg = (k, d) => { const a = process.argv.find((x) => x === '--' + k || x.startsWith('--' + k + '=')); return a ? (a.includes('=') ? a.split('=').slice(1).join('=') : '1') : d; };
const OUT = path.resolve(arg('out', path.join(os.tmpdir(), 'ovalia-bancs'))), PAR = +arg('par', 3), TRY = +arg('essais', 1), SLOW = +arg('temps', 1), LONG = arg('long', '') === '1';
const H = 'harness/', A = 'audit/';
/* n : nom · c : commande (%c : dossier des captures) · t : temps limite (s) · seul · long */
const G = {
  base: [
    { n: 'statique', c: H + 'statique.js', t: 60 },
    { n: 'fiches', c: H + 'fiches.js', t: 400 },
    { n: 'determinism', c: H + 'determinism.js', t: 500 },
    { n: 'rapide', c: H + 'rapide.js', t: 400 },          // le mode rapide donne les mêmes courses que le jeu complet
    { n: 'project-check', c: H + 'project-check.js', t: 300 },
    { n: 'save-migration', c: H + 'save-migration.js', t: 300 },
    { n: 'nav', c: H + 'nav.js', t: 400 },
    { n: 'effets-reglages', c: H + 'effets-reglages.js', t: 120 },          // chaque option fait ce que dit sa phrase
    { n: 'reglages', c: H + 'reglages.js', t: 500 }
  ],
  course: [
    { n: 'races-1', c: H + 'races.js --max=40 --part=1/4', t: 600 },
    { n: 'races-2', c: H + 'races.js --max=40 --part=2/4', t: 600 },
    { n: 'races-3', c: H + 'races.js --max=40 --part=3/4', t: 600 },
    { n: 'races-4', c: H + 'races.js --max=40 --part=4/4', t: 600 },
    { n: 'secteurs-drs', c: H + 'secteurs-drs.js --out=%c', t: 500 },
    { n: 'depart', c: A + 'depart.js --pairs=gp:road,gt:road', t: 300 },
    { n: 'penal-1', c: A + 'penal.js --skip=B,C --seeds=1', t: 900 },
    { n: 'penal-2', c: A + 'penal.js --skip=B,C --seeds=2', t: 900 },
    { n: 'penal-3', c: A + 'penal.js --skip=A', t: 900 },
    { n: 'direction-gp', c: H + 'direction-gp.js', t: 400 },
    { n: 'promesses-1', c: H + 'promesses.js --part=1/2', t: 400 },
    { n: 'promesses-2', c: H + 'promesses.js --part=2/2', t: 400 },
    { n: 'tours-vrais', c: A + 'tours-vrais.js', t: 400 },
    { n: 'tenir', c: H + 'tenir.js', t: 400 },          // une voiture neuve, conduite comme un joueur, finit la course
    { n: 'batterie-fe-1', c: H + 'batterie-fe.js --tracks=city,roads', t: 1200 },          // les adversaires de la Formule électrique finissent aussi
    { n: 'batterie-fe-2', c: H + 'batterie-fe.js --tracks=rovalin,corniche', t: 1200 },
    { n: 'tenir-tout', c: H + 'tenir.js --tout', t: 3000, long: 1 },
    { n: 'attaque', c: A + 'attaque.js --pairs=gt:road,stock:inter,gp:riviera,kart:kart2,late:short --seeds=1,2 --sec=90', t: 900 },
    { n: 'direction', c: A + 'direction.js', t: 900 },
    { n: 'caracteres', c: A + 'caracteres.js --out=%c', t: 600 },
    { n: 'reprise', c: A + 'reprise.js', t: 600 },
    { n: 'flashback', c: H + 'flashback.js', t: 300 },
    { n: 'enchainements', c: H + 'enchainements.js', t: 300 },
    { n: 'glisse', c: H + 'glisse.js', t: 300 },
    { n: 'coach', c: H + 'coach.js --out=%c', t: 900 },
    { n: 'fluidite', c: H + 'fluidite.js --out=%c', t: 600 },
    { n: 'courses-longues', c: H + 'races.js --max=120', t: 3000, long: 1 },
    { n: 'memoire', c: H + 'memoire.js', t: 1500, long: 1 }
  ],
  spectacle: [
    { n: 'temps-forts', c: H + 'temps-forts.js --shots=%c', t: 700 },
    { n: 'rediffusion', c: H + 'rediffusion.js', t: 500 },
    { n: 'plafonds', c: H + 'plafonds.js', t: 400 },
    { n: 'vues', c: H + 'vues.js', t: 400 },
    { n: 'tele', c: H + 'tele.js --shots=%c', t: 700 },
    { n: 'podium', c: H + 'podium.js --shots=%c', t: 1200, seul: 1 },
    { n: 'son', c: A + 'son.js', t: 300, seul: 1 },
    { n: 'musique', c: A + 'musique.js', t: 300, seul: 1 }
  ],
  affichage: [
    { n: 'standings', c: H + 'standings.js --out=%c', t: 500 },
    { n: 'mfd', c: H + 'mfd.js --out=%c', t: 600 },
    { n: 'pneus-pluie', c: H + 'pneus-pluie.js', t: 300 },
    { n: 'superpositions-1', c: H + 'superpositions.js --part=1/5 --par=2 --images=%c', t: 900 },
    { n: 'superpositions-2', c: H + 'superpositions.js --part=2/5 --par=2 --images=%c', t: 900 },
    { n: 'superpositions-3', c: H + 'superpositions.js --part=3/5 --par=2 --images=%c', t: 900 },
    { n: 'superpositions-4', c: H + 'superpositions.js --part=4/5 --par=2 --images=%c', t: 900 },
    { n: 'superpositions-5', c: H + 'superpositions.js --part=5/5 --par=2 --images=%c', t: 900 },
    { n: 'radio', c: H + 'radio.js --out=%c', t: 900 },
    { n: 'confort', c: H + 'confort.js', t: 600 },
    { n: 'voix', c: H + 'voix.js', t: 400 },
    { n: 'categories', c: H + 'categories.js --sec=15', t: 600 },
    { n: 'piste-gp', c: H + 'piste-gp.js', t: 400 },
    { n: 'epoques-1', c: H + 'epoques.js --part=gp', t: 600 },
    { n: 'epoques-2', c: H + 'epoques.js --part=autres', t: 600 },
    { n: 'regles-1', c: H + 'regles.js --only=A,B', t: 400 },
    { n: 'regles-2', c: H + 'regles.js --only=C,D', t: 400 },
    { n: 'volant', c: H + 'volant.js --out=%c', t: 600 },
    { n: 'inclinaison', c: H + 'inclinaison.js --out=%c', t: 400 },
    { n: 'qualifs-1', c: H + 'qualifs.js --shots=%c --skip=C,D,E,F', t: 900 },
    { n: 'qualifs-2', c: H + 'qualifs.js --shots=%c --skip=A,B', t: 900 },
    { n: 'ui-en-1', c: H + 'ui.js --lang=en --part=1/3', t: 900 },
    { n: 'ui-en-2', c: H + 'ui.js --lang=en --part=2/3', t: 900 },
    { n: 'ui-en-3', c: H + 'ui.js --lang=en --part=3/3', t: 900 },
    { n: 'ui-fr-1', c: H + 'ui.js --lang=fr --part=1/3', t: 900, long: 1 },
    { n: 'ui-fr-2', c: H + 'ui.js --lang=fr --part=2/3', t: 900, long: 1 },
    { n: 'ui-fr-3', c: H + 'ui.js --lang=fr --part=3/3', t: 900, long: 1 },
  ],
  carriere: [
    { n: 'pilote-1', c: H + 'pilote.js --cats=kart --skip=B', t: 900 },
    { n: 'pilote-2', c: H + 'pilote.js --cats=late,midget --skip=B', t: 900 },
    { n: 'pilote-3', c: H + 'pilote.js --cats=gt,rx', t: 900 },
    { n: 'recit-1', c: H + 'recit.js --skip=B,C,D', t: 600 },
    { n: 'recit-2', c: H + 'recit.js --skip=A', t: 600 },
    { n: 'calendrier', c: H + 'calendrier.js --out=%c', t: 300 },
    { n: 'carriere-vraie', c: H + 'carriere-vraie.js', t: 300 },
    { n: 'journal', c: H + 'journal.js --out=%c', t: 300 },
    { n: 'developpement', c: H + 'developpement.js', t: 600 },
    { n: 'achats', c: H + 'achats.js', t: 900 },
    { n: 'intersaison-1', c: A + 'intersaison.js --cats=gp,stock --seasons=6', t: 900 },
    { n: 'intersaison-2', c: A + 'intersaison.js --cats=gt,kart --seasons=6', t: 900 },
    { n: 'patron', c: A + 'patron.js', t: 900 },
    { n: 'histoire', c: H + 'story.js', t: 900 },
    { n: 'equilibre', c: H + 'equilibre.js', t: 1500, long: 1 }
  ],
  qg: [
    { n: 'patron-ui', c: A + 'patron-ui.js --shots=%c', t: 600 },
    { n: 'ecuries', c: A + 'ecuries.js --out=%c', t: 600 },
    { n: 'menu-carriere', c: H + 'menu-carriere.js --out=%c', t: 600 },
    { n: 'trophees', c: H + 'trophees.js --out=%c', t: 600 },
    { n: 'ecurie', c: H + 'ecurie.js --out=%c', t: 600 },
    { n: 'weekend-1', c: H + 'weekend.js --skip=C,D --part=1/4', t: 900 },
    { n: 'weekend-2', c: H + 'weekend.js --skip=A,C,D --part=2/4', t: 900 },
    { n: 'weekend-3', c: H + 'weekend.js --skip=A,C,D --part=3/4', t: 900 },
    { n: 'weekend-4', c: H + 'weekend.js --skip=A,C,D --part=4/4', t: 900 },
    { n: 'weekend-simule', c: H + 'weekend.js --skip=A,B', t: 900 }
  ],
  categories: [
    { n: 'disciplines-1', c: H + 'disciplines.js --out=%c --level=4 --sec=6 --part=1/4', t: 900 },
    { n: 'disciplines-2', c: H + 'disciplines.js --out=%c --level=4 --sec=6 --part=2/4', t: 900 },
    { n: 'disciplines-3', c: H + 'disciplines.js --out=%c --level=4 --sec=6 --part=3/4', t: 900 },
    { n: 'disciplines-4', c: H + 'disciplines.js --out=%c --level=4 --sec=6 --part=4/4', t: 900 },
    { n: 'numeros-1', c: A + 'numeros.js --shots=%c --part=1/4', t: 600 },
    { n: 'numeros-2', c: A + 'numeros.js --shots=%c --part=2/4', t: 600 },
    { n: 'numeros-3', c: A + 'numeros.js --shots=%c --part=3/4', t: 600 },
    { n: 'numeros-4', c: A + 'numeros.js --shots=%c --part=4/4', t: 600 },
    { n: 'silhouettes', c: A + 'silhouettes.js', t: 600 }
  ],
  image: [
    { n: 'tribunes', c: A + 'tribunes.js', t: 720 },
    { n: 'garage', c: H + 'garage.js --shots=%c', t: 600 },
    { n: 'mecanos', c: H + 'mecanos.js', t: 300 },
    { n: 'modeles', c: H + 'modeles.js --shots=%c', t: 500 },
    { n: 'effets', c: H + 'effets.js --out=%c', t: 700 },
    { n: 'sechage', c: H + 'sechage.js --out=%c', t: 500 },
    { n: 'public', c: H + 'public.js --out=%c', t: 700 },
    { n: 'chevauchements', c: H + 'chevauchements.js --skip=A --tracks=road,vallon,short,kart1,rx1,sarthe,mont,city', t: 900 },
    { n: 'contexte-1', c: H + 'contexte.js --levels=3,4 --discs=kart:kart1 --out=%c', t: 700 },
    { n: 'contexte-2', c: H + 'contexte.js --levels=3,4 --discs=stock:short --out=%c', t: 700 },
    { n: 'contexte-3', c: H + 'contexte.js --levels=3,4 --discs=gp:road --out=%c', t: 700 },
    { n: 'carrosserie', c: H + 'carrosserie.js', t: 1500, long: 1 },
    { n: 'chevauchements-tout', c: H + 'chevauchements.js', t: 3000, long: 1 },
    { n: 'reflets', c: H + 'reflets.js', t: 3000, long: 1 },
    { n: 'niveaux', c: H + 'niveaux.js', t: 1500, long: 1, seul: 1 },
    { n: 'contexte-max', c: H + 'contexte.js --levels=7 --discs=kart:kart1,stock:short', t: 900, long: 1 }
  ],
  enligne: [
    { n: 'en-ligne', c: H + 'en-ligne.js', t: 1200, seul: 1 },
    { n: 'arrivees-en-ligne', c: H + 'arrivees-en-ligne.js', t: 600, seul: 1 },
    { n: 'synchro', c: H + 'synchro.js', t: 900, seul: 1 },
    { n: 'mise-a-jour', c: H + 'mise-a-jour.js', t: 300 },
    { n: 'kart-en-ligne', c: H + 'modes.js --only=net --out=%c', t: 900, seul: 1 },
    { n: 'defi', c: H + 'defi.js --out=%c', t: 600 },
    { n: 'modes', c: H + 'modes.js --out=%c', t: 700 },
    { n: 'route-1', c: H + 'route.js --part=1/2', t: 400 }, { n: 'route-2', c: H + 'route.js --part=2/2', t: 400 },
    { n: 'doigt', c: H + 'doigt.js --out=%c', t: 400 },
    { n: 'sauvegarde', c: H + 'sauvegarde.js', t: 600, seul: 1 },
    { n: 'anti-triche-1', c: H + 'anti-triche.js --skip=A,B,D', t: 1200, seul: 1 },
    { n: 'anti-triche-2', c: H + 'anti-triche.js --skip=A,B,C', t: 1200, seul: 1 },
    { n: 'anti-triche-ia', c: H + 'anti-triche.js --skip=C,D', t: 2400, seul: 1, long: 1 }
  ]
};
/* mode rapide (docs/TESTS-RAPIDES.md). Ces bancs ne jugent aucune image, ou seulement celles qu'ils allument eux-mêmes (L.image) : ils tournent sans dessin ni décor (2), ou sans dessin seulement (1 : ils ont
   besoin du décor, pour les caméras ou les objets posés). Un banc absent de ces listes garde le jeu complet. OVALIA_RAPIDE=0 : le jeu complet pour tous */
const RAPIDE = {
  2: ('tenir tenir-tout batterie-fe promesses tours-vrais direction-gp fiches glisse determinism project-check save-migration nav reglages effets-reglages races secteurs-drs depart penal attaque direction caracteres reprise flashback enchainements ' +
    'courses-longues mfd pneus-pluie radio confort voix categories regles qualifs ui-en ui-fr pilote recit calendrier carriere-vraie journal epoques piste-gp developpement achats intersaison patron histoire ' +
    'equilibre weekend weekend-simule en-ligne arrivees-en-ligne kart-en-ligne synchro defi modes sauvegarde anti-triche anti-triche-ia numeros silhouettes superpositions').split(' '),
  1: ('mecanos route doigt coach temps-forts rediffusion plafonds vues tele podium son musique standings volant inclinaison patron-ui ecuries chevauchements chevauchements-tout tribunes disciplines').split(' ')
};
const tronc = (n) => n.replace(/-\d+$/, ''), mode = (n) => process.env.OVALIA_RAPIDE || (RAPIDE[2].includes(tronc(n)) ? '2' : RAPIDE[1].includes(tronc(n)) ? '1' : '0');
/* durées mesurées sur les machines de GitHub (s, 27 déc. 2026, trois bancs à la fois ; ici, compter la moitié), pour répartir les bancs entre les machines et lancer les plus
   longs d'abord ; un banc absent compte 200 s. Les remettre à jour avec le journal d'un passage sur main */
const DUREE = {
  achats: 75, 'anti-triche-1': 182, 'anti-triche-2': 73, 'anti-triche-ia': 960, 'arrivees-en-ligne': 147, attaque: 208, 'batterie-fe-1': 294, 'batterie-fe-2': 533, calendrier: 28,
  caracteres: 61, 'carriere-vraie': 177, categories: 103, chevauchements: 131, 'chevauchements-tout': 1904, coach: 230, confort: 154, 'contexte-1': 1083, 'contexte-2': 506,
  'contexte-3': 390, 'contexte-max': 568, 'courses-longues': 2304, defi: 113, depart: 28, determinism: 181, developpement: 29, direction: 326, 'direction-gp': 99, 'disciplines-1': 509,
  'disciplines-2': 458, 'disciplines-3': 355, 'disciplines-4': 572, doigt: 125, ecurie: 309, ecuries: 238, effets: 872, 'effets-reglages': 16, 'en-ligne': 285, enchainements: 139,
  'epoques-1': 149, 'epoques-2': 104, fiches: 131, flashback: 186, fluidite: 338, garage: 438, glisse: 25, histoire: 85, inclinaison: 101, 'intersaison-1': 108, 'intersaison-2': 139,
  journal: 53, 'kart-en-ligne': 64, mecanos: 138, memoire: 880, 'menu-carriere': 163, mfd: 188, 'mise-a-jour': 110, modeles: 425, modes: 210, musique: 24, nav: 56, niveaux: 688,
  'numeros-1': 350, 'numeros-2': 337, 'numeros-3': 380, 'numeros-4': 139, patron: 437, 'patron-ui': 183, 'penal-1': 278, 'penal-2': 428, 'penal-3': 46, 'pilote-1': 655, 'pilote-2': 533,
  'pilote-3': 882, 'piste-gp': 73, plafonds: 96, 'pneus-pluie': 64, podium: 483, 'project-check': 145, 'promesses-1': 66, 'promesses-2': 288, public: 694, 'qualifs-1': 212,
  'qualifs-2': 375, 'races-1': 203, 'races-2': 195, 'races-3': 288, 'races-4': 210, radio: 328, rapide: 117, 'recit-1': 344, 'recit-2': 186, rediffusion: 95, reflets: 3552, reglages: 34,
  'regles-1': 61, 'regles-2': 52, reprise: 173, 'route-1': 65, 'route-2': 81, sauvegarde: 75, 'save-migration': 41, sechage: 399, 'secteurs-drs': 126, silhouettes: 373, son: 75,
  standings: 170, statique: 1, 'superpositions-1': 466, 'superpositions-2': 327, 'superpositions-3': 562, 'superpositions-4': 442, 'superpositions-5': 535, synchro: 182, tele: 471,
  'temps-forts': 466, tenir: 162, 'tenir-tout': 1280, 'tours-vrais': 82, tribunes: 300, trophees: 230, 'ui-en-1': 229, 'ui-en-2': 905, 'ui-en-3': 355, 'ui-fr-1': 1008, 'ui-fr-2': 1008,
  'ui-fr-3': 1008, voix: 58, volant: 285, vues: 240, 'weekend-1': 505, 'weekend-2': 594, 'weekend-3': 526, 'weekend-4': 824, 'weekend-simule': 396
};
/* --tranche=3/18 : la troisième de 18 parts de durées voisines (le plus long d'abord, à la machine la moins chargée). Plusieurs bancs (--par)
   tournent ensemble sur une machine : un banc ordinaire y pèse sa durée divisée par --par ; un banc « seul », sa durée entière. */
const CIBLE = 720, poids = (b) => (DUREE[b.n] || 200) / (b.seul ? 1 : PAR);
function tranche(all, spec) {
  const [i, n] = spec.split('/').map(Number), load = Array(n).fill(0), out = [], w = poids;
  for (const b of all.slice().sort((x, y) => w(y) - w(x))) { const k = load.indexOf(Math.min(...load)); load[k] += w(b); if (k === i - 1) out.push(b); }
  return out;
}
/* --modifies[=référence] : seulement les bancs des fichiers changés depuis la référence (origin/main), envoyés ou non. Pour le travail en cours :
   GitHub, lui, lance tout. Un fichier que la table ne connaît pas fait lancer le socle (le jeu s'ouvre, menus, sauvegardes, déterminisme, courses). */
const SOCLE = ['statique', 'nav', 'determinism', 'save-migration', 'races'];
const COMMUN = /^tools\/harness\/(lib|serve|faux-serveur)\.js$|^\.github\/workflows\/bancs|^vendor\//;          // sert à tous les bancs : tout est relancé
const TABLE = [
  [/04b-phys|05-car|05b-mech|08-input|14-sound|15-game|ingenieur|mfd|15h-menus/, ['effets-reglages', 'reglages']],
  [/plafonds|09-camera|track|circuits|04-world|ponts|decors/, ['plafonds']],
  [/09-camera|09b-replay|zzzn-vues/, ['vues']],
  [/track|circuits|04-world|05e-content|05-car|matieres|relief/, ['route']],
  [/doigt|08-input|15zzo-zones|15zg-phone|css\//, ['doigt']],
  [/^sw\.js|17-pwa|sw-version/, ['mise-a-jour']],
  [/^(docs|graphify-out)\/|\.md$/, []],
  [/lang|i18n/, ['ui-en', 'fiches']],
  [/15m-perf|16-main|15zk-finitions|15-game|15n-race|css\//, ['fluidite']],
  [/css\/|index\.html|menus|15g-ui|15u-ui|accueil|phone|a11y|zzg-nav/, ['nav', 'ui-en', 'standings', 'menu-carriere']],
  [/10-ai|10b-ligne|phys|05-car|05b-mech|assist/, ['races', 'determinism', 'secteurs-drs', 'depart', 'disciplines', 'attaque', 'caracteres', 'penal', 'reprise']],
  [/track|circuits|karting|ovale|terre|monoplaces|endurance/, ['races', 'disciplines', 'chevauchements']],
  [/world|scenery|look|gfx|tribunes|barriers|rendu|matieres|ombres|ultrabas|paysage|night|lieux|decor|perf/, ['tribunes', 'contexte', 'chevauchements', 'reglages']],
  [/05[tuw]-|bodies|livery|cats|chassis|content|pieces|garage|vehicules|modeles/, ['numeros', 'silhouettes', 'garage', 'disciplines']],
  [/04b-phys|05-car|05b-mech|05c-bodies|cats2|15zd-modes|strategie/, ['glisse']],
  [/career|carriere|meta|pilote|recit|histoire|voie-|13[a-z]-|developpement|jours|intersaison|save/, ['save-migration', 'pilote', 'recit', 'intersaison', 'histoire', 'achats', 'developpement']],
  [/catcareer|career|weekend|save/, ['calendrier']],
  [/career|pilote|argent|patron|weekend|intersaison|13k|rules|15-game/, ['carriere-vraie']],
  [/journal|temps-forts|career|save/, ['journal']],
  [/quick|15c-rules|15n-race|15-game|zd-modes|strategie|modes3|13b-meta/, ['promesses']],
  [/phys|05-car|05c-bodies|05b-mech|10-ai|10b-ligne|track|circuits|epoques|05zt-tours|cats2/, ['tours-vrais']],
  [/defi|quick|modes3|15g-ui|comptes/, ['defi']],
  [/modes|kartfun|quick|15c-rules|flashback|15-game/, ['modes']],
  [/05-car|05b-mech|10-ai|audio2|zzd-radio|schema|tele|classement|flashback|15-game|07-pit/, ['enchainements']],
  [/kartfun|reseau|salon|arbitre/, ['kart-en-ligne']],
  [/05-car|04b-phys|05m-reel|05g-cats2|15p-cats2|strategie|assist/, ['tenir']], [/05-car|04b-phys|05m-reel|05g-cats2|15p-cats2|10-ai|10b-ligne/, ['batterie-fe']],
  [/05-car|cats2|15n-race|physique2/, ['piste-gp']],
  [/epoques|05-car|05b-mech|05m-reel|05c-|quick|intersaison|15n-race/, ['epoques']],
  [/trophees/, ['trophees']],
  [/modeles|bodies|05-car|content|cats2|garage|quick|save|salon/, ['modeles']],
  [/ecurie|patron/, ['patron', 'patron-ui', 'ecuries', 'ecurie']],
  [/rules|race\.js|penal|arbitre|incidents|flashback|pits|07-pit|stands|strategie|zzzj-direction|epoques/, ['penal', 'direction', 'direction-gp', 'reprise', 'flashback', 'secteurs-drs']],
  [/04b-phys|05-car|matieres|04d-look|04-world/, ['sechage']],
  [/public|tribunes|pitlife|figures|07-pit|03b-pits/, ['public']],
  [/06[cef]-|07-pit|accueil|15zb-vehicules/, ['mecanos']],
  [/06-fx|terre/, ['effets', 'determinism', 'flashback']],
  [/04g-barriers|03-track|05h-tracks3/, ['effets', 'chevauchements']],          // dégagements : le bac à gravier doit rester là où le banc des effets le cherche
  [/sound|audio|moteurs|05s-modeles/, ['son']],
  [/14d-voix|audio2|15zzd-radio|10-ai|13b-meta|^voix|tools.voix/, ['voix']],
  [/audio2|musique/, ['musique']],
  [/weekend|qualif|modes|quick|duo/, ['weekend', 'qualifs']],
  [/coach|15u-ui3/, ['coach', 'flashback']],
  [/phys|bodies|catcareer|audio2|radio|mfd|classement|strategie|circuits/, ['categories']],
  [/05z-sports/, ['regles', 'categories', 'penal']],
  [/rules|race\.js|strategie|mfd|quick|12-save|15-game|zd-modes/, ['regles']],
  [/camera|15u-ui3|audio2|radio|tele\.js|career2|career4/, ['confort']],
  [/mfd|strategie|04b-phys|05z-sports/, ['pneus-pluie']],
  [/radio|mfd|classement|standings|volant|ingenieur/, ['radio', 'mfd', 'volant', 'standings']],
  [/replay|camera|tele|temps-forts|podium|06c-figures/, ['tele', 'temps-forts', 'rediffusion', 'podium']],
  [/enligne|reseau|salon|comptes|sauvegarde|classements|supabase/, ['en-ligne', 'arrivees-en-ligne', 'synchro', 'sauvegarde', 'anti-triche']],
  [/zd-modes|circuits|grands-traces|content/, ['arrivees-en-ligne']]          // derby et drift en ligne ; un circuit ajouté doit avoir son classement du monde
];
function modifies(all) {
  const ref = arg('modifies', '') === '1' ? 'origin/main' : arg('modifies', '');
  const git = (a) => cp.execFileSync('git', a, { cwd: path.join(__dirname, '..', '..'), encoding: 'utf8' }).split('\n').filter(Boolean);
  const base = git(['merge-base', 'HEAD', ref])[0];          // le point de départ de la branche : ce que main a reçu depuis ne compte pas
  const files = [...new Set(git(['diff', '--name-only', base]).concat(git(['ls-files', '--others', '--exclude-standard'])))];
  const want = new Set(['statique']), stem = tronc;
  for (const f of files) {
    const own = all.filter((b) => f === 'tools/' + b.c.split(' ')[0]);
    if (own.length) { own.forEach((b) => want.add(stem(b.n))); continue; }
    if (COMMUN.test(f)) return all;
    const rows = TABLE.filter(([re]) => re.test(f));
    (rows.length ? rows.flatMap((r) => r[1]) : SOCLE).forEach((n) => want.add(n));
  }
  console.log(files.length + ' fichier(s) changé(s) depuis ' + ref);
  return all.filter((b) => want.has(stem(b.n)));
}
const groups = arg('groupes', Object.keys(G).join(',')).split(','), only = arg('bancs', '').split(',').filter(Boolean);
for (const g of groups) if (!G[g]) { console.error('Groupe inconnu : ' + g + ' (' + Object.keys(G).join(', ') + ')'); process.exit(2); }
for (const n of only) if (!Object.values(G).flat().some((b) => b.n === n)) { console.error('Banc inconnu : ' + n); process.exit(2); }
let list = groups.flatMap((g) => G[g].map((b) => Object.assign({ g }, b))).filter((b) => (only.length ? only.includes(b.n) : LONG || !b.long));
if (arg('modifies', '')) list = modifies(list);
/* --plan[=18] : combien de machines pour cette liste (environ CIBLE secondes chacune, au plus 18) ; écrit la liste JSON des tranches pour GitHub */
if (arg('plan', '')) {
  const max = arg('plan', '') === '1' ? 18 : +arg('plan', ''), work = list.reduce((t, b) => t + poids(b), 0), n = Math.max(1, Math.min(max, Math.ceil(work / CIBLE)));
  console.log(list.length + ' bancs, ' + n + ' machine(s) : ' + list.map((b) => b.n).join(', '));
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'tranches=' + JSON.stringify(Array.from({ length: n }, (x, i) => i + 1 + '/' + n)) + '\n');
  process.exit(0);
}
if (arg('tranche', '')) list = tranche(list, arg('tranche', ''));
if (arg('liste', '')) { for (const b of list) console.log(b.g.padEnd(11) + b.n.padEnd(20) + 'node tools/' + b.c + (b.long ? '   (long)' : '') + (b.seul ? '   (seul)' : '')); process.exit(0); }

const ROOT = path.join(__dirname, '..', '..'), live = new Set();
const BAD = /^\s*(ÉCHEC|FAIL)(?![A-ZÉ])/, WHY = /ÉCHEC|\bFAIL\b|À CORRIGER|pageerror|\bError\b/;
function run(b, k) {
  return new Promise((done) => {
    const cap = path.join(OUT, 'captures', b.n), a = b.c.replace('%c', cap).split(' '), file = path.join(OUT, b.n + (k ? '-essai' + (k + 1) : '') + '.txt'), t0 = Date.now();
    if (b.c.includes('%c')) fs.mkdirSync(cap, { recursive: true });
    const p = cp.spawn(process.execPath, [path.join(ROOT, 'tools', a[0])].concat(a.slice(1)), { cwd: OUT, env: Object.assign({}, process.env, { OVALIA_RAPIDE: mode(b.n) }), detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'] });          // cwd : un banc qui écrit « à côté de lui » n'écrit jamais dans le jeu
    let txt = '', late = false; live.add(p);
    const stop = () => { try { process.kill(process.platform === 'win32' ? p.pid : -p.pid, 'SIGKILL'); } catch (e) { /* déjà fini */ } };          // tout le groupe : le navigateur part avec le banc
    p.stop = stop;
    const tm = setTimeout(() => { late = true; stop(); }, b.t * SLOW * 1000);
    p.stdout.on('data', (d) => { txt += d; }); p.stderr.on('data', (d) => { txt += d; });
    p.on('close', (code) => {
      clearTimeout(tm); live.delete(p); fs.writeFileSync(file, '$ node tools/' + a.join(' ') + '\n\n' + txt);
      const lines = txt.split('\n'), said = lines.filter((l) => BAD.test(l)), okRun = !late && code === 0 && !said.length;
      done({ ok: okRun, s: Math.round((Date.now() - t0) / 1000), note: lines.filter((l) => /^\s*(NON JUGÉ|CHARGEMENT RELANCÉ)/.test(l)).slice(0, 8).map((l) => l.trim().slice(0, 240)), why: okRun ? [] : (late ? ['temps limite dépassé (' + b.t * SLOW + ' s)'] : []).concat((said.length ? said : lines.filter((l) => WHY.test(l))).slice(0, 6).map((l) => l.trim().slice(0, 240))), code });
    });
  });
}
async function bench(b) {
  let r, k = 0, avant = null; for (; k < TRY; k++) { r = await run(b, k); if (r.ok) break; avant = r; }
  if (r.ok && avant) r.note = avant.why.slice(0, 2).map((w) => 'NON JUGÉ au 1er essai : ' + w).concat(r.note);          // un banc qui passe une fois sur deux : dire pourquoi, sans aller ouvrir les journaux
  Object.assign(b, r, { again: r.ok && k > 0 ? k + 1 : 0 });
  console.log((r.ok ? 'OK     ' : 'ÉCHEC  ') + b.g + ' · ' + b.n + ' (' + r.s + ' s)' + (b.again ? ' · au ' + b.again + 'e essai' : '') + r.why.concat(r.note).map((w) => '\n         ' + w).join(''));
  if (!r.ok && process.env.GITHUB_ACTIONS) console.log('::error title=Banc ' + b.n + '::' + (r.why[0] || 'code de sortie ' + r.code).replace(/[\r\n]/g, ' '));
}
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { for (const p of live) p.stop(); process.exit(130); });
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const t0 = Date.now(), q = list.filter((b) => !b.seul).sort((x, y) => (DUREE[y.n] || 200) - (DUREE[x.n] || 200)), alone = list.filter((b) => b.seul);
  await Promise.all(Array.from({ length: PAR }, async () => { while (q.length) await bench(q.shift()); }));
  for (const b of alone) await bench(b);
  const bad = list.filter((b) => !b.ok), md = ['## Bancs : ' + (bad.length ? bad.length + ' échec(s) sur ' + list.length : list.length + ' sur ' + list.length + ' passent') + ' · ' + (arg('tranche', '') ? 'tranche ' + arg('tranche', '') : groups.join(', ')) + ' · ' + Math.round((Date.now() - t0) / 60000) + ' min', '',
    '| Banc | Verdict | Durée |', '|---|---|---|'].concat(list.map((b) => '| ' + b.n + ' | ' + (b.ok ? '✅' + (b.again ? ' au ' + b.again + 'e essai' : '') + b.note.map((w) => '<br>⚠️ ' + w.replace(/\|/g, '\\|')).join('') : '❌ ' + b.why.join('<br>').replace(/\|/g, '\\|')) + ' | ' + b.s + ' s |'), '', '');
  fs.writeFileSync(path.join(OUT, 'bilan.md'), md.join('\n')); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md.join('\n'));
  console.log('\n' + (bad.length ? bad.length + ' échec(s) : ' + bad.map((b) => b.n).join(', ') : 'TOUT PASSE') + ' · ' + list.length + ' bancs · ' + OUT); process.exit(bad.length ? 1 : 0);
})();

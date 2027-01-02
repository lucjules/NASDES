#!/usr/bin/env node
'use strict';
/* Tous les bancs qui rendent un verdict, lancés par groupes (audit 8, lot I). La même commande sert sur ta machine et sur GitHub
   (.github/workflows/bancs.yml), qui les répartit sur 12 machines au plus, selon leurs vraies durées et les machines libres (memo.js).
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
const Memo = require('./memo.js'), H = 'harness/', A = 'audit/';
/* Un banc par ligne, et tout ce qui le concerne sur sa ligne : deux branches qui ajoutent chacune un banc ne se gênent plus.
   n : nom · c : commande (%c : dossier des captures) · t : temps limite (s) · seul · long
   d : durée sur une machine de GitHub (s, trois bancs à la fois ; ici, compter la moitié), pour répartir les bancs et lancer les plus longs d'abord (absente : 200)
   r : mode rapide (docs/TESTS-RAPIDES.md), pour un banc qui ne juge aucune image, ou seulement celles qu'il allume lui-même (L.image). 2 : ni dessin ni
       décor ; 1 : sans dessin seulement (il lui faut le décor : caméras, objets posés) ; absent : le jeu complet. OVALIA_RAPIDE=0 : le jeu complet pour tous */
const G = {
  base: [
    { n: 'statique', c: H + 'statique.js', t: 60, d: 1 },
    { n: 'fiches', c: H + 'fiches.js', t: 400, d: 131, r: 2 },
    { n: 'determinism', c: H + 'determinism.js', t: 500, d: 181, r: 2 },
    { n: 'rapide', c: H + 'rapide.js', t: 400, d: 117 },          // le mode rapide donne les mêmes courses que le jeu complet
    { n: 'project-check', c: H + 'project-check.js', t: 300, d: 145, r: 2 },
    { n: 'save-migration', c: H + 'save-migration.js', t: 300, d: 41, r: 2 },
    { n: 'nav', c: H + 'nav.js', t: 400, d: 90, r: 2 },
    { n: 'demarrage', c: H + 'demarrage.js', t: 400, d: 90, r: 2 },
    { n: 'effets-reglages', c: H + 'effets-reglages.js', t: 120, d: 16, r: 2 },          // chaque option fait ce que dit sa phrase
    { n: 'reglages', c: H + 'reglages.js', t: 500, d: 34, r: 2 },
  ],
  course: [
    { n: 'races-1', c: H + 'races.js --max=40 --part=1/4', t: 600, d: 203, r: 2 },
    { n: 'races-2', c: H + 'races.js --max=40 --part=2/4', t: 600, d: 195, r: 2 },
    { n: 'races-3', c: H + 'races.js --max=40 --part=3/4', t: 600, d: 288, r: 2 },
    { n: 'races-4', c: H + 'races.js --max=40 --part=4/4', t: 600, d: 210, r: 2 },
    { n: 'secteurs-drs', c: H + 'secteurs-drs.js --out=%c', t: 500, d: 126, r: 2 },
    { n: 'depart', c: A + 'depart.js --pairs=gp:road,tour:road', t: 300, d: 28, r: 2 },
    { n: 'penal-1', c: A + 'penal.js --skip=B,C --seeds=1', t: 900, d: 278, r: 2 },
    { n: 'penal-2', c: A + 'penal.js --skip=B,C --seeds=2', t: 900, d: 428, r: 2 },
    { n: 'penal-3', c: A + 'penal.js --skip=A', t: 900, d: 46, r: 2 },
    { n: 'direction-gp', c: H + 'direction-gp.js', t: 400, d: 99, r: 2 },
    { n: 'promesses-1', c: H + 'promesses.js --part=1/2', t: 400, d: 66, r: 2 },
    { n: 'promesses-2', c: H + 'promesses.js --part=2/2', t: 400, d: 288, r: 2 },
    { n: 'tours-vrais', c: A + 'tours-vrais.js', t: 400, d: 82, r: 2 },
    { n: 'sols-vrais', c: A + 'sols-vrais.js', t: 400, d: 90, r: 2 },
    { n: 'tenir', c: H + 'tenir.js', t: 600, d: 162, r: 2 },          // une voiture neuve, conduite comme un joueur, finit la course
    { n: 'batterie-fe-1', c: H + 'batterie-fe.js --tracks=city', t: 1200, d: 440, r: 2 },          // les adversaires de la Formule électrique finissent aussi
    { n: 'batterie-fe-2', c: H + 'batterie-fe.js --tracks=rovalin,corniche', t: 1200, d: 630, r: 2 },
    { n: 'batterie-fe-3', c: H + 'batterie-fe.js --tracks=roads', t: 1200, d: 440, r: 2 },
    { n: 'tenir-tout', c: H + 'tenir.js --tout', t: 3000, d: 1280, r: 2, long: 1 },
    { n: 'attaque', c: A + 'attaque.js --pairs=gt:road,stock:inter,gp:riviera,kart:kart2,late:short --seeds=1,2 --duels=1,2,3,4 --sec=90', t: 1200, d: 420, r: 2 },
    { n: 'direction', c: A + 'direction.js', t: 900, d: 326, r: 2 },
    { n: 'caracteres', c: A + 'caracteres.js --out=%c', t: 600, d: 61, r: 2 },
    { n: 'reprise', c: A + 'reprise.js', t: 600, d: 173, r: 2 },
    { n: 'flashback', c: H + 'flashback.js', t: 300, d: 186, r: 2 },
    { n: 'image', c: H + 'image.js', t: 300, d: 48 },
    { n: 'enchainements', c: H + 'enchainements.js', t: 300, d: 139, r: 2 },
    { n: 'conduite', c: H + 'conduite.js --only=A,B,D', t: 400, d: 120, r: 2 },          // deux conduites, 25 fiches, volant à fond avec et sans aides
    { n: 'sensations', c: H + 'sensations.js', t: 300, d: 60, r: 2 },
    { n: 'conduite-1', c: H + 'conduite.js --only=C --part=1/4', t: 900, d: 240, r: 2 },
    { n: 'conduite-2', c: H + 'conduite.js --only=C --part=2/4', t: 900, d: 240, r: 2 },
    { n: 'conduite-3', c: H + 'conduite.js --only=C --part=3/4', t: 900, d: 240, r: 2 },
    { n: 'conduite-4', c: H + 'conduite.js --only=C --part=4/4', t: 900, d: 240, r: 2 },
    { n: 'drift', c: H + 'drift.js', t: 300, d: 60, r: 2 },
    { n: 'glisse', c: H + 'glisse.js', t: 300, d: 25, r: 2 },
    { n: 'coach', c: H + 'coach.js --out=%c', t: 900, d: 230, r: 1 },
    { n: 'fluidite', c: H + 'fluidite.js --out=%c', t: 600, d: 338 },
    { n: 'courses-longues', c: H + 'races.js --max=120', t: 3000, d: 2304, r: 2, long: 1 },
    { n: 'memoire', c: H + 'memoire.js', t: 1500, d: 880, long: 1 },
  ],
  spectacle: [
    { n: 'temps-forts', c: H + 'temps-forts.js --shots=%c', t: 700, d: 466, r: 1 },
    { n: 'rediffusion', c: H + 'rediffusion.js', t: 500, d: 95, r: 1 },
    { n: 'plafonds', c: H + 'plafonds.js', t: 400, d: 96, r: 1 },
    { n: 'vues', c: H + 'vues.js', t: 400, d: 240, r: 1 },
    { n: 'aides', c: H + 'aides.js', t: 120, d: 24, r: 2 },
    { n: 'replays-gardes', c: H + 'replays-gardes.js', t: 500, d: 200, r: 1 },          // garder une course, fermer le jeu, la revoir, l'effacer
    { n: 'photo', c: H + 'photo.js', t: 700, d: 200, r: 1 },          // chaque réglage photo agit seul, la course ne bouge pas, le fichier a la bonne taille
    { n: 'tele-1', c: H + 'tele.js --shots=%c --skip=B', t: 700, d: 500, r: 1 },
    { n: 'tele-2', c: H + 'tele.js --shots=%c --skip=A,C', t: 700, d: 600, r: 1 },
    { n: 'grille-1', c: H + 'grille.js --skip=B,C,D --part=1/2', t: 900, d: 280, r: 1 },          // du monde sur la grille dans les 25 sports, et la piste libre au départ (docs/GRILLE.md)
    { n: 'grille-2', c: H + 'grille.js --skip=B,C,D --part=2/2', t: 900, d: 280, r: 1 },
    { n: 'grille-3', c: H + 'grille.js --skip=A', t: 600, d: 150, r: 1 },
    { n: 'arrivees', c: H + 'arrivees.js', t: 900, d: 128, r: 1 },          // la scène d'après-course de chaque sport (docs/ARRIVEES.md)
    { n: 'podium', c: H + 'podium.js --shots=%c', t: 1200, d: 483, r: 1, seul: 1 },
    { n: 'son', c: A + 'son.js', t: 300, d: 90, r: 1, seul: 1 },
    { n: 'musique', c: A + 'musique.js', t: 300, d: 24, r: 1, seul: 1 },
  ],
  affichage: [
    { n: 'standings', c: H + 'standings.js --out=%c', t: 500, d: 170, r: 1 },
    { n: 'mfd', c: H + 'mfd.js --out=%c', t: 600, d: 188, r: 2 },
    { n: 'pneus-pluie', c: H + 'pneus-pluie.js', t: 300, d: 64, r: 2 },
    { n: 'avant-course', c: H + 'avant-course.js', t: 300, d: 70, r: 2 },
    { n: 'superpositions-1', c: H + 'superpositions.js --part=1/5 --par=2 --images=%c', t: 900, d: 466, r: 2 },
    { n: 'superpositions-2', c: H + 'superpositions.js --part=2/5 --par=2 --images=%c', t: 900, d: 327, r: 2 },
    { n: 'superpositions-3', c: H + 'superpositions.js --part=3/5 --par=2 --images=%c', t: 900, d: 562, r: 2 },
    { n: 'superpositions-4', c: H + 'superpositions.js --part=4/5 --par=2 --images=%c', t: 900, d: 442, r: 2 },
    { n: 'superpositions-5', c: H + 'superpositions.js --part=5/5 --par=2 --images=%c', t: 900, d: 535, r: 2 },
    { n: 'radio', c: H + 'radio.js --out=%c', t: 900, d: 328, r: 2 },
    { n: 'confort', c: H + 'confort.js', t: 600, d: 154, r: 2 },
    { n: 'voix', c: H + 'voix.js', t: 400, d: 58, r: 2 },
    { n: 'categories', c: H + 'categories.js --sec=15', t: 600, d: 103, r: 2 },
    { n: 'piste-gp', c: H + 'piste-gp.js', t: 400, d: 73, r: 2 },
    { n: 'epoques-1', c: H + 'epoques.js --part=gp', t: 600, d: 149, r: 2 },
    { n: 'epoques-2', c: H + 'epoques.js --part=autres', t: 600, d: 104, r: 2 },
    { n: 'regles-1', c: H + 'regles.js --only=A,B', t: 400, d: 61, r: 2 },
    { n: 'regles-2', c: H + 'regles.js --only=C,D', t: 400, d: 52, r: 2 },
    { n: 'volant', c: H + 'volant.js --out=%c', t: 600, d: 285, r: 1 },
    { n: 'inclinaison', c: H + 'inclinaison.js --out=%c', t: 400, d: 101, r: 1 },
    { n: 'retour-force', c: H + 'retour-force.js', t: 500, d: 150, r: 2 },          // retour de force : un faux volant qui tourne vraiment ; rien ne change pour qui n'en a pas
    { n: 'qualifs-1', c: H + 'qualifs.js --shots=%c --skip=C,D,E,F', t: 900, d: 212, r: 2 },
    { n: 'qualifs-2', c: H + 'qualifs.js --shots=%c --skip=A,B', t: 900, d: 375, r: 2 },
    { n: 'garage-qualifs', c: H + 'garage-qualifs.js', t: 600, d: 90, r: 1 },          // ta voiture dans ton box en qualifications, le chrono attend ta sortie
    { n: 'arrets', c: H + 'arrets.js', t: 600, d: 150, r: 1 },          // un arrêt complet : personne dans la voiture, bec sur la carrosserie
    { n: 'commissaires', c: H + 'commissaires.js', t: 600, d: 130, r: 1 },          // aucun commissaire en l'air, sur tous les circuits
    { n: 'ui-en-1', c: H + 'ui.js --lang=en --part=1/3', t: 900, d: 229, r: 2 },
    { n: 'ui-en-2', c: H + 'ui.js --lang=en --part=2/3', t: 1500, d: 905, r: 2 },
    { n: 'ui-en-3', c: H + 'ui.js --lang=en --part=3/3', t: 900, d: 355, r: 2 },
    { n: 'ui-fr-1', c: H + 'ui.js --lang=fr --part=1/3', t: 900, d: 1008, r: 2, long: 1 },
    { n: 'ui-fr-2', c: H + 'ui.js --lang=fr --part=2/3', t: 900, d: 1008, r: 2, long: 1 },
    { n: 'ui-fr-3', c: H + 'ui.js --lang=fr --part=3/3', t: 900, d: 1008, r: 2, long: 1 },
  ],
  carriere: [
    { n: 'pilote-1', c: H + 'pilote.js --cats=kart --skip=B', t: 900, d: 655, r: 2 },
    { n: 'pilote-2', c: H + 'pilote.js --cats=late,midget --skip=B', t: 900, d: 533, r: 2 },
    { n: 'pilote-3', c: H + 'pilote.js --cats=gt --skip=B', t: 900, d: 450, r: 2 },
    { n: 'pilote-4', c: H + 'pilote.js --cats=rx', t: 900, d: 550, r: 2 },
    { n: 'scenes', c: H + 'scenes.js', t: 400, d: 45, r: 1 },
    { n: 'recit-1', c: H + 'recit.js --skip=B,C,D', t: 600, d: 344, r: 2 },
    { n: 'recit-2', c: H + 'recit.js --skip=A', t: 600, d: 186, r: 2 },
    { n: 'epreuves', c: H + 'epreuves.js', t: 900, d: 200, r: 2, seul: 1 },
    { n: 'hiver', c: H + 'hiver.js', t: 500, d: 90, r: 1 },
    { n: 'calendrier', c: H + 'calendrier.js --out=%c', t: 300, d: 28, r: 2 },
    { n: 'carriere-vraie', c: H + 'carriere-vraie.js', t: 300, d: 177, r: 2 },
    { n: 'mon-ecurie', c: H + 'mon-ecurie.js', t: 300, d: 24, r: 2 },
    { n: 'local', c: H + 'local.js --out=%c', t: 400, d: 70, r: 1 },          // le local en cinq niveaux, les travaux, la visite
    { n: 'creation', c: H + 'creation.js', t: 300, d: 60, r: 2 },          // créer son écurie en huit étapes
    { n: 'journal', c: H + 'journal.js --out=%c', t: 300, d: 53, r: 2 },
    { n: 'developpement', c: H + 'developpement.js', t: 600, d: 29, r: 2 },
    { n: 'achats', c: H + 'achats.js', t: 900, d: 75, r: 2 },
    { n: 'intersaison-1', c: A + 'intersaison.js --cats=gp,stock --seasons=6', t: 900, d: 108, r: 2 },
    { n: 'intersaison-2', c: A + 'intersaison.js --cats=gt,kart --seasons=6', t: 900, d: 139, r: 2 },
    { n: 'patron', c: A + 'patron.js', t: 900, d: 437, r: 2 },
    { n: 'histoire', c: H + 'story.js', t: 900, d: 85, r: 2 },
    { n: 'equilibre', c: H + 'equilibre.js', t: 1500, r: 2, long: 1 },
  ],
  qg: [
    { n: 'patron-ui', c: A + 'patron-ui.js --shots=%c', t: 600, d: 183, r: 1 },
    { n: 'ecuries', c: A + 'ecuries.js --out=%c', t: 600, d: 238, r: 1 },
    { n: 'menu-carriere', c: H + 'menu-carriere.js --out=%c', t: 600, d: 163 },
    { n: 'niveau', c: H + 'niveau.js --out=%c', t: 300, d: 60, r: 2 },
    { n: 'trophees', c: H + 'trophees.js --out=%c', t: 600, d: 230, seul: 1 },
    { n: 'ecurie', c: H + 'ecurie.js --out=%c', t: 600, d: 309 },
    { n: 'weekend-1', c: H + 'weekend.js --skip=C,D --part=1/6', t: 900, d: 550, r: 2 },
    { n: 'weekend-2', c: H + 'weekend.js --skip=A,C,D --part=2/6', t: 900, d: 550, r: 2 },
    { n: 'weekend-3', c: H + 'weekend.js --skip=A,C,D --part=3/6', t: 900, d: 550, r: 2 },
    { n: 'weekend-4', c: H + 'weekend.js --skip=A,C,D --part=4/6', t: 900, d: 550, r: 2 },
    { n: 'weekend-5', c: H + 'weekend.js --skip=A,C,D --part=5/6', t: 900, d: 550, r: 2 },
    { n: 'weekend-6', c: H + 'weekend.js --skip=A,C,D --part=6/6', t: 900, d: 550, r: 2 },
    { n: 'weekend-simule', c: H + 'weekend.js --skip=A,B', t: 900, d: 396, r: 2 },
  ],
  categories: [
    { n: 'disciplines-1', c: H + 'disciplines.js --out=%c --level=4 --sec=6 --part=1/4', t: 900, d: 509, r: 1 },
    { n: 'disciplines-2', c: H + 'disciplines.js --out=%c --level=4 --sec=6 --part=2/4', t: 900, d: 458, r: 1 },
    { n: 'disciplines-3', c: H + 'disciplines.js --out=%c --level=4 --sec=6 --part=3/4', t: 900, d: 355, r: 1 },
    { n: 'disciplines-4', c: H + 'disciplines.js --out=%c --level=4 --sec=6 --part=4/4', t: 900, d: 572, r: 1 },
    { n: 'numeros-1', c: A + 'numeros.js --shots=%c --part=1/4', t: 600, d: 350, r: 2 },
    { n: 'numeros-2', c: A + 'numeros.js --shots=%c --part=2/4', t: 600, d: 337, r: 2 },
    { n: 'numeros-3', c: A + 'numeros.js --shots=%c --part=3/4', t: 600, d: 380, r: 2 },
    { n: 'numeros-4', c: A + 'numeros.js --shots=%c --part=4/4', t: 600, d: 139, r: 2 },
    { n: 'silhouettes', c: A + 'silhouettes.js', t: 600, d: 373, r: 2 },
  ],
  image: [
    { n: 'tribunes', c: A + 'tribunes.js', t: 720, d: 300, r: 1 },
    { n: 'garage', c: H + 'garage.js --shots=%c', t: 600, d: 438 },
    { n: 'mecanos', c: H + 'mecanos.js', t: 600, d: 360, r: 1 },
    { n: 'paddock', c: H + 'paddock.js', t: 240, d: 60, r: 1 },
    { n: 'perso', c: H + 'perso.js', t: 120, d: 16 },
    { n: 'pilotes', c: H + 'pilotes.js', t: 400, d: 90, r: 2 },          // le corps du pilote ne traverse aucune voiture
    { n: 'fiche-1', c: H + 'fiche.js --cats=tour,gt,hyper,drift', t: 600, d: 120, r: 2 },          // points forts et faibles, voitures secrètes
    { n: 'fiche-2', c: H + 'fiche.js --cats=rx,stock,truck,retro,late,derby,monster,heavy', t: 600, d: 200, r: 2 },
    { n: 'modeles', c: H + 'modeles.js --shots=%c', t: 500, d: 425 },
    { n: 'effets-1', c: H + 'effets.js --scenes=calme,terre,herbe,gravier,derive --out=%c', t: 1500, d: 600 },
    { n: 'effets-2', c: H + 'effets.js --scenes=depart,pluie,choc,mur --out=%c', t: 1500, d: 550 },
    { n: 'sechage', c: H + 'sechage.js --out=%c', t: 500, d: 399 },
    { n: 'public-1', c: H + 'public.js --cas=gp:road,stock:short --out=%c', t: 1200, d: 450 },
    { n: 'public-2', c: H + 'public.js --cas=kart:kart1,rx:rx1,fe:urbain --out=%c', t: 1200, d: 500 },
    { n: 'chevauchements', c: H + 'chevauchements.js --skip=A --tracks=road,vallon,short,kart1,rx1,sarthe,mont,city', t: 900, d: 131, r: 1 },
    { n: 'contexte-1', c: H + 'contexte.js --levels=3 --discs=kart:kart1 --out=%c', t: 1200, d: 600 },
    { n: 'contexte-2', c: H + 'contexte.js --levels=4 --discs=kart:kart1 --out=%c', t: 1200, d: 600 },
    { n: 'contexte-3', c: H + 'contexte.js --levels=3 --discs=stock:short --out=%c', t: 1200, d: 600 },
    { n: 'contexte-4', c: H + 'contexte.js --levels=4 --discs=stock:short --out=%c', t: 1200, d: 600 },
    { n: 'contexte-5', c: H + 'contexte.js --levels=3 --discs=gp:road --out=%c', t: 1200, d: 600 },
    { n: 'contexte-6', c: H + 'contexte.js --levels=4 --discs=gp:road --out=%c', t: 1200, d: 600 },
    { n: 'carrosserie', c: H + 'carrosserie.js', t: 1500, long: 1 },
    { n: 'chevauchements-tout', c: H + 'chevauchements.js', t: 3000, d: 1904, r: 1, long: 1 },
    { n: 'reflets', c: H + 'reflets.js', t: 3000, d: 3552, long: 1 },
    { n: 'niveaux', c: H + 'niveaux.js', t: 1500, d: 688, long: 1, seul: 1 },
    { n: 'contexte-max', c: H + 'contexte.js --levels=7 --discs=kart:kart1,stock:short', t: 900, d: 568, long: 1 },
  ],
  enligne: [
    { n: 'en-ligne', c: H + 'en-ligne.js', t: 1200, d: 285, r: 2, seul: 1 },
    { n: 'arrivees-en-ligne', c: H + 'arrivees-en-ligne.js', t: 600, d: 147, r: 2, seul: 1 },
    { n: 'synchro', c: H + 'synchro.js', t: 900, d: 182, r: 2, seul: 1 },
    { n: 'mise-a-jour', c: H + 'mise-a-jour.js', t: 300, d: 110 },
    { n: 'kart-en-ligne', c: H + 'modes.js --only=net --out=%c', t: 900, d: 64, r: 2, seul: 1 },
    { n: 'qualifs-en-ligne', c: H + 'qualifs-en-ligne.js', t: 900, d: 420, r: 2, seul: 1 },          // qualifications synchronisées, ancien client, hôte qui part
    { n: 'salon-circuit', c: H + 'salon-circuit.js', t: 600, d: 240, r: 2, seul: 1 },          // D51 : circuit créé par l'hôte, reçu et couru par l'invité, retiré en partant
    { n: 'defi', c: H + 'defi.js --out=%c', t: 600, d: 113, r: 2 },
    { n: 'modes', c: H + 'modes.js --out=%c', t: 700, d: 210, r: 2 },
    { n: 'versions', c: H + 'versions.js', t: 600, d: 90, r: 2 },
    { n: 'vivant', c: H + 'vivant.js', t: 400, d: 60, r: 2 },
    { n: 'ciel', c: H + 'ciel.js', t: 300, d: 40, r: 2 },
    { n: 'salles-1', c: H + 'salles.js --only=soiree,enligne,halle,cinema', t: 600, d: 200, r: 1 }, { n: 'salles-2', c: H + 'salles.js --only=etages,parking,usine', t: 900, d: 260, r: 1 }, { n: 'salles-3', c: H + 'salles.js --only=serre,hangar', t: 600, d: 90, r: 1 },
    { n: 'route-1', c: H + 'route.js --part=1/2', t: 400, d: 65, r: 1 },
    { n: 'route-2', c: H + 'route.js --part=2/2', t: 400, d: 81, r: 1 },
    { n: 'doigt', c: H + 'doigt.js --out=%c', t: 400, d: 125, r: 1 },
    { n: 'sauvegarde', c: H + 'sauvegarde.js', t: 600, d: 75, r: 2, seul: 1 },
    { n: 'anti-triche-1', c: H + 'anti-triche.js --skip=A,B,D', t: 1200, d: 182, r: 2, seul: 1 },
    { n: 'anti-triche-2', c: H + 'anti-triche.js --skip=A,B,C', t: 1200, d: 73, r: 2, seul: 1 },
    { n: 'anti-triche-ia', c: H + 'anti-triche.js --skip=C,D', t: 2400, d: 960, r: 2, seul: 1, long: 1 },
  ]
};
const tronc = (n) => n.replace(/-\d+$/, '');
/* --tranche=3/18 : la troisième de 18 parts de durées voisines (le plus long d'abord, à la machine la moins chargée). Plusieurs bancs (--par)
   tournent ensemble sur une machine : un banc ordinaire y pèse sa durée divisée par --par ; un banc « seul », sa durée entière. */
const CIBLE = 720, poids = (b) => (b.d || 200) / (b.seul ? 1 : PAR);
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
  [/00a-paquets|00-i18n|00b-|00c-|15-game|16-main|15zk-finitions|05c-bodies|05s-modeles|05[tuvwx]a?-|15zf[a-g]|zzhb-grilles|06[nop]-|scenes3d|index\.html/, ['demarrage']],          // rien de trop au menu, chaque paquet se suffit
  [/05pa-arbres|05pb-decors/, ['image', 'plafonds']],          // aucun arbre sur la piste, aucun ne tourne
  [/15zh-details|05p-paysage|05-car|05t-stock|05d-livery|05db-logos|04a-marques|15q-custom|15x-editor|15ze-editor2|harness\/image/, ['image']],
  [/05cb-drift|15zzzs0|05-car|08-input/, ['drift']],
  [/05cb-drift|15zzzs0/, ['glisse', 'weekend-simule', 'modes', 'arrivees-en-ligne', 'categories']],
  [/04b-phys|05-car|05b-mech|08-input|14-sound|15-game|ingenieur|mfd|15h-menus/, ['effets-reglages', 'reglages']],
  [/plafonds|09-camera|track|circuits|04-world|ponts|decors/, ['plafonds']],
  [/09-camera|09b-replay|zzzn-vues/, ['vues']],
  [/09b-replay|zzzo-replays|15zzi-temps-forts/, ['replays-gardes']],
  [/09d-photo|09b-replay|15l-ambiance|zzg-nav|harness\/photo/, ['photo']],
  [/05-car|04b-phys|15zn-mat|09-camera|04d-look|12-save/, ['sensations']],
  [/05-car|04b-phys|05c-bodies|05ca-conduite|05m-reel|10-ai|15zr-phys/, ['conduite']],
  [/05-car|11-assist|11b-traj|10b-ligne|12-save/, ['aides']],
  [/track|circuits|04-world|05e-content|05-car|matieres|relief/, ['route']],
  [/doigt|08-input|15zzo-zones|15zg-phone|css\//, ['doigt']],
  [/volant|retour-force|08-input|16-main/, ['retour-force']],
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
  [/06[mno]-(plateau|lieux)|scenes3d|histoire|recit|voie-|embranchement|15zx-terre|06[ghij]-|16-main/, ['scenes']],
  [/catcareer|career|weekend|save/, ['calendrier']],
  [/career|pilote|argent|patron|weekend|intersaison|13k|rules|15-game/, ['carriere-vraie']],
  [/epreuves|15zzzr-ambiances|13o-temps|15zz-endurance|modes4|careerlife/, ['epreuves']],
  [/journal|temps-forts|career|save/, ['journal']],
  [/quick|15c-rules|15n-race|15-game|zd-modes|strategie|modes3|13b-meta/, ['promesses']],
  [/phys|05-car|05c-bodies|05b-mech|10-ai|10b-ligne|track|circuits|epoques|05zt-tours|cats2/, ['tours-vrais']],
  [/phys|05-car|05c-bodies|05se-versions|05zu-sols|sols-vrais/, ['sols-vrais']],
  [/defi|quick|modes3|15g-ui|comptes/, ['defi']],
  [/modes|kartfun|quick|15c-rules|flashback|15-game/, ['modes']],
  [/05-car|05b-mech|10-ai|audio2|zzd-radio|schema|tele|classement|flashback|15-game|07-pit/, ['enchainements']],
  [/kartfun|reseau|salon|arbitre/, ['kart-en-ligne', 'qualifs-en-ligne']],
  [/versions|miroir|03-track|circuits|tracks|10-ai|12-save/, ['versions']],
  [/vivant|versions|04g-barriers|tracks|10-ai|15zzl-flashback/, ['vivant']],
  [/ciel|04b-phys|15l-ambiance/, ['ciel']],
  [/salles|etages|serre|soiree|comptoir|03-track|matieres|r-tracks3/, ['salles']], [/hiver|soiree|epreuves|recit|acte1/, ['hiver']],
  [/05-car|04b-phys|05m-reel|05g-cats2|15p-cats2|strategie|assist/, ['tenir']], [/05-car|04b-phys|05m-reel|05g-cats2|15p-cats2|10-ai|10b-ligne/, ['batterie-fe']],
  [/05-car|cats2|15n-race|physique2/, ['piste-gp']],
  [/epoques|05-car|05b-mech|05m-reel|05c-|quick|intersaison|15n-race/, ['epoques']],
  [/trophees/, ['trophees']],
  [/13t-niveau|13u-palmares|niveau/, ['niveau', 'trophees', 'save-migration', 'modes']],
  [/modeles|bodies|05-car|content|cats2|garage|quick|save|salon/, ['modeles']],
  [/fiche|modeles|concepts|epoques|conduite/, ['fiche']],
  [/moteurs|patron|concepts|ecurie|career|save/, ['mon-ecurie']],
  [/creation|toi|accueil|moteurs|patron|career|perso|sponsor/, ['creation']],
  [/loca(l|ux)|garage|accueil|13i-dev|13o-temps|patron|ecurie/, ['local']],
  [/ecurie|patron|13p-moteurs/, ['patron', 'patron-ui', 'ecuries', 'ecurie']],
  [/rules|race\.js|penal|arbitre|incidents|flashback|pits|07-pit|stands|strategie|zzzj-direction|epoques/, ['penal', 'direction', 'direction-gp', 'reprise', 'flashback', 'secteurs-drs']],
  [/04b-phys|05-car|matieres|04d-look|04-world/, ['sechage']],
  [/public|tribunes|pitlife|figures|proches|07-pit|03b-pits/, ['public']],
  [/06[ghij]-|^perso|tools.perso/, ['perso']], [/06[ghijk]-|^perso|tools.perso|05[tuvx]|05va|05c-bodies|05s-modeles|05ze|15q-custom|15l-ambiance/, ['pilotes']],
  [/06[cefghijl]-|07-pit|accueil|15zb-vehicules/, ['mecanos']],
  [/06[flm]-|accueil|quick|parcours|15h-menus/, ['paddock']],
  [/06-fx|terre/, ['effets', 'determinism', 'flashback']],
  [/04g-barriers|03-track|05h-tracks3/, ['effets', 'chevauchements']],          // dégagements : le bac à gravier doit rester là où le banc des effets le cherche
  [/sound|audio|moteurs|05s-modeles/, ['son']],
  [/14d-voix|audio2|15zzd-radio|10-ai|13b-meta|^voix|tools.voix/, ['voix']],
  [/audio2|musique/, ['musique']],
  [/weekend|qualif|modes|quick|duo/, ['weekend', 'qualifs']],
  [/qualif|zzyc-box|15s-pitlife|03b-pits|05z-sports/, ['garage-qualifs']],
  [/07-pit|06c-figures|proches/, ['arrets']],
  [/z-incidents|04g-barriers|05p-paysage|05l-ponts/, ['commissaires']],
  [/coach|15u-ui3/, ['coach', 'flashback']],
  [/phys|bodies|catcareer|audio2|radio|mfd|classement|strategie|circuits/, ['categories']],
  [/05z-sports/, ['regles', 'categories', 'penal']],
  [/rules|race\.js|strategie|mfd|quick|12-save|15-game|zd-modes/, ['regles']],
  [/camera|15u-ui3|audio2|radio|tele\.js|career2|career4/, ['confort']],
  [/mfd|strategie|04b-phys|05z-sports/, ['pneus-pluie']],
  [/avant|previsions|direction|04b-phys|05z-sports|15zzg-nav/, ['avant-course']],
  [/radio|mfd|classement|standings|volant|ingenieur/, ['radio', 'mfd', 'volant', 'standings']],
  [/grille|arrivees|fete|06[cghijl]-|zzh-tele|15n-race/, ['grille']],
  [/podium|arrivees|fete|06[ghij]-|13q-toi|^perso/, ['arrivees']],
  [/replay|camera|tele|temps-forts|podium|06c-figures/, ['tele', 'temps-forts', 'rediffusion', 'podium']],
  [/enligne|reseau|salon|comptes|sauvegarde|classements|supabase/, ['en-ligne', 'qualifs-en-ligne', 'arrivees-en-ligne', 'synchro', 'sauvegarde', 'anti-triche']],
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
{ const vu = new Set(); for (const b of Object.values(G).flat()) { if (vu.has(b.n)) { console.error('Banc écrit deux fois : ' + b.n + ' (fusion à relire)'); process.exit(2); } vu.add(b.n); } }
const groups = arg('groupes', Object.keys(G).join(',')).split(','), only = arg('bancs', '').split(',').filter(Boolean);
for (const g of groups) if (!G[g]) { console.error('Groupe inconnu : ' + g + ' (' + Object.keys(G).join(', ') + ')'); process.exit(2); }
for (const n of only) if (!Object.values(G).flat().some((b) => b.n === n)) { console.error('Banc inconnu : ' + n); process.exit(2); }
let list = groups.flatMap((g) => G[g].map((b) => Object.assign({ g }, b))).filter((b) => (only.length ? only.includes(b.n) : LONG || !b.long));
if (arg('modifies', '')) list = modifies(list);
/* --plan[=12] : répartit cette liste sur des machines (environ CIBLE secondes chacune, au plus 12) et l'écrit pour GitHub : [{ nom: '1/6', bancs: 'a,b' }].
   --memoire=tout : retire les bancs déjà passés sur exactement les mêmes fichiers, et prend les vraies durées et le nombre de machines libres ;
   --memoire=durees : pareil, sans rien retirer. Voir memo.js */
if (arg('plan', '')) {
  let max = arg('plan', '') === '1' ? 12 : +arg('plan', ''), deja = [], commun = ''; const mode = arg('memoire', '');
  if (mode) {
    const E = Memo.empreintes(Object.values(G).flat()), m = Memo.essaie(() => Memo.memoire(E.commun), { passes: new Set(), durees: {} }); commun = E.commun;
    for (const b of list) b.d = m.durees[b.n] || b.d;
    if (mode === 'tout') { deja = list.filter((b) => b.n !== 'statique' && m.passes.has(E.de(b))); list = list.filter((b) => !deja.includes(b)); }          // statique (1 s) reste : il faut au moins une machine
    max = Math.min(max, Memo.essaie(Memo.libres, 6));
  }
  const work = list.reduce((t, b) => t + poids(b), 0), n = Math.max(1, Math.min(max, list.length, Math.ceil(work / CIBLE))), parts = Array.from({ length: n }, (x, i) => tranche(list, i + 1 + '/' + n)).filter((p) => p.length);
  const dit = list.length + ' bancs à lancer sur ' + parts.length + ' machine(s), environ ' + Math.ceil(Math.max(...parts.map((p) => p.reduce((t, b) => t + poids(b), 0))) / 60) + ' min' + (deja.length ? ' ; ' + deja.length + ' déjà passés sur exactement les mêmes fichiers : ' + deja.map((b) => b.n).join(', ') : '');
  console.log(dit); parts.forEach((p, i) => console.log('  ' + (i + 1) + ' : ' + p.map((b) => b.n).join(', ')));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, dit + '\n');
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'commun=' + commun + '\ntranches=' + JSON.stringify(parts.map((p, i) => ({ nom: i + 1 + '/' + parts.length, bancs: p.map((b) => b.n).join(',') }))) + '\n');
  process.exit(0);
}
if (only.length) list.sort((a, b) => only.indexOf(a.n) - only.indexOf(b.n));          // l'ordre demandé : le plan met déjà les plus longs d'abord
if (arg('tranche', '')) list = tranche(list, arg('tranche', ''));
if (arg('liste', '')) { for (const b of list) console.log(b.g.padEnd(11) + b.n.padEnd(20) + 'node tools/' + b.c + (b.long ? '   (long)' : '') + (b.seul ? '   (seul)' : '')); process.exit(0); }

const ROOT = path.join(__dirname, '..', '..'), live = new Set();
const BAD = /^\s*(ÉCHEC|FAIL)(?![A-ZÉ])/, WHY = /ÉCHEC|\bFAIL\b|À CORRIGER|pageerror|\bError\b/;
function run(b, k) {
  return new Promise((done) => {
    const cap = path.join(OUT, 'captures', b.n), a = b.c.replace('%c', cap).split(' '), file = path.join(OUT, b.n + (k ? '-essai' + (k + 1) : '') + '.txt'), t0 = Date.now();
    if (b.c.includes('%c')) fs.mkdirSync(cap, { recursive: true });
    const p = cp.spawn(process.execPath, [path.join(ROOT, 'tools', a[0])].concat(a.slice(1)), { cwd: OUT, env: Object.assign({}, process.env, { OVALIA_RAPIDE: process.env.OVALIA_RAPIDE || String(b.r || 0) }), detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'] });          // cwd : un banc qui écrit « à côté de lui » n'écrit jamais dans le jeu
    let txt = '', late = false; live.add(p);
    const stop = () => { try { process.kill(process.platform === 'win32' ? p.pid : -p.pid, 'SIGKILL'); } catch (e) { /* déjà fini */ } };          // tout le groupe : le navigateur part avec le banc
    p.stop = stop;
    const tm = setTimeout(() => { late = true; stop(); }, b.t * SLOW * 1000);
    const add = (d) => { txt += d; if (txt.length > 4e6) txt = txt.slice(-2e6); };          // saturation : un banc bavard ne doit pas manger la mémoire de la machine
    p.stdout.on('data', add); p.stderr.on('data', add);
    p.on('close', (code) => {
      clearTimeout(tm); live.delete(p); fs.writeFileSync(file, '$ node tools/' + a.join(' ') + '\n\n' + txt);
      const lines = txt.split('\n'), said = lines.filter((l) => BAD.test(l)), okRun = !late && code === 0 && !said.length;
      done({ ok: okRun, s: Math.round((Date.now() - t0) / 1000), note: lines.filter((l) => /^\s*(NON JUGÉ|CHARGEMENT RELANCÉ)/.test(l)).slice(0, 8).map((l) => l.trim().slice(0, 240)), why: okRun ? [] : (late ? ['temps limite dépassé (' + b.t * SLOW + ' s)'] : []).concat((said.length ? said : lines.filter((l) => WHY.test(l))).slice(0, 6).map((l) => l.trim().slice(0, 240))), code });
    });
  });
}
/* --mesures=fichier : durée et empreinte de chaque banc, écrites au fur et à mesure (un passage arrêté garde ce qu'il a déjà montré). ok : du premier coup seulement */
const MES = arg('mesures', ''), EMP = MES ? Memo.empreintes(Object.values(G).flat()) : null, faits = {};
function mesure(b) { if (MES) { faits[b.n] = { s: b.s, ok: b.ok && !b.again, e: EMP.de(b) }; fs.writeFileSync(MES, JSON.stringify(faits)); } }
async function bench(b) {
  let r, k = 0, avant = null; for (; k < TRY; k++) { r = await run(b, k); if (r.ok) break; avant = r; }
  if (r.ok && avant) r.note = avant.why.slice(0, 2).map((w) => 'NON JUGÉ au 1er essai : ' + w).concat(r.note);          // un banc qui passe une fois sur deux : dire pourquoi, sans aller ouvrir les journaux
  Object.assign(b, r, { again: r.ok && k > 0 ? k + 1 : 0 }); mesure(b);
  console.log((r.ok ? 'OK     ' : 'ÉCHEC  ') + b.g + ' · ' + b.n + ' (' + r.s + ' s)' + (b.again ? ' · au ' + b.again + 'e essai' : '') + r.why.concat(r.note).map((w) => '\n         ' + w).join(''));
  if (!r.ok && process.env.GITHUB_ACTIONS) console.log('::error title=Banc ' + b.n + '::' + (r.why[0] || 'code de sortie ' + r.code).replace(/[\r\n]/g, ' '));
}
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { for (const p of live) p.stop(); process.exit(130); });
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const t0 = Date.now(), q = list.filter((b) => !b.seul).sort((x, y) => (only.length ? 0 : (y.d || 200) - (x.d || 200))), alone = list.filter((b) => b.seul);
  await Promise.all(Array.from({ length: PAR }, async () => { while (q.length) await bench(q.shift()); }));
  for (const b of alone) await bench(b);
  const bad = list.filter((b) => !b.ok), md = ['## Bancs : ' + (bad.length ? bad.length + ' échec(s) sur ' + list.length : list.length + ' sur ' + list.length + ' passent') + ' · ' + (arg('tranche', '') ? 'tranche ' + arg('tranche', '') : groups.join(', ')) + ' · ' + Math.round((Date.now() - t0) / 60000) + ' min', '',
    '| Banc | Verdict | Durée |', '|---|---|---|'].concat(list.map((b) => '| ' + b.n + ' | ' + (b.ok ? '✅' + (b.again ? ' au ' + b.again + 'e essai' : '') + b.note.map((w) => '<br>⚠️ ' + w.replace(/\|/g, '\\|')).join('') : '❌ ' + b.why.join('<br>').replace(/\|/g, '\\|')) + ' | ' + b.s + ' s |'), '', '');
  fs.writeFileSync(path.join(OUT, 'bilan.md'), md.join('\n')); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md.join('\n'));
  console.log('\n' + (bad.length ? bad.length + ' échec(s) : ' + bad.map((b) => b.n).join(', ') : 'TOUT PASSE') + ' · ' + list.length + ' bancs · ' + OUT); process.exit(bad.length ? 1 : 0);
})();

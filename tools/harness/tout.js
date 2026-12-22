#!/usr/bin/env node
'use strict';
/* Tous les bancs qui rendent un verdict, lancés par groupes (audit 8, lot I). La même commande sert sur ta machine et sur GitHub
   (.github/workflows/bancs.yml), qui lance un groupe par machine à chaque envoi.
   - chaque banc tourne dans son processus, avec un temps limite ; ses sorties vont dans <out>/<banc>.txt, ses captures dans <out>/captures/<banc>/ ;
   - un banc échoue si son code de sortie n'est pas 0, s'il dépasse son temps, ou s'il écrit une ligne « ÉCHEC » ;
   - les bancs sensibles à la charge (seul: 1) passent après les autres, un par un ;
   - une ligne « NON JUGÉ » (mesure de fluidité ou de temps réel sur une machine trop lente) n'est pas un échec, mais elle est écrite dans le bilan ; pareil pour un chargement de page relancé ;
   - --essais=2 : un banc en échec est relancé une fois ; s'il passe, c'est écrit dans le bilan (« au 2e essai »), pas caché.
   Usage : node tools/harness/tout.js [--groupes=base,course] [--bancs=nav,son] [--long] [--par=3] [--essais=1] [--temps=1] [--out=dossier] [--liste]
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
    { n: 'project-check', c: H + 'project-check.js', t: 300 },
    { n: 'save-migration', c: H + 'save-migration.js', t: 300 },
    { n: 'nav', c: H + 'nav.js', t: 400 },
    { n: 'reglages', c: H + 'reglages.js', t: 500 }
  ],
  course: [
    { n: 'races', c: H + 'races.js --max=40', t: 900 },
    { n: 'secteurs-drs', c: H + 'secteurs-drs.js --out=%c', t: 500 },
    { n: 'depart', c: A + 'depart.js --pairs=gp:road,gt:road', t: 300 },
    { n: 'penal', c: A + 'penal.js', t: 900 },
    { n: 'direction', c: A + 'direction.js', t: 900 },
    { n: 'reprise', c: A + 'reprise.js', t: 600 },
    { n: 'flashback', c: H + 'flashback.js', t: 300 },
    { n: 'courses-longues', c: H + 'races.js --max=120', t: 3000, long: 1 },
    { n: 'memoire', c: H + 'memoire.js', t: 1500, long: 1 }
  ],
  spectacle: [
    { n: 'temps-forts', c: H + 'temps-forts.js --shots=%c', t: 700 },
    { n: 'tele', c: H + 'tele.js --shots=%c', t: 700 },
    { n: 'podium', c: H + 'podium.js --shots=%c', t: 1200, seul: 1 },
    { n: 'son', c: A + 'son.js', t: 300, seul: 1 }
  ],
  affichage: [
    { n: 'standings', c: H + 'standings.js --out=%c', t: 500 },
    { n: 'mfd', c: H + 'mfd.js --out=%c', t: 600 },
    { n: 'radio', c: H + 'radio.js --out=%c', t: 900 },
    { n: 'volant', c: H + 'volant.js --out=%c', t: 600 },
    { n: 'qualifs', c: H + 'qualifs.js --shots=%c', t: 900 },
    { n: 'ui-en', c: H + 'ui.js --lang=en', t: 1200 },
    { n: 'ui-fr', c: H + 'ui.js --lang=fr', t: 1200, long: 1 }
  ],
  carriere: [
    { n: 'pilote', c: H + 'pilote.js', t: 1000 },
    { n: 'recit', c: H + 'recit.js', t: 600 },
    { n: 'developpement', c: H + 'developpement.js', t: 600 },
    { n: 'achats', c: H + 'achats.js', t: 900 },
    { n: 'intersaison', c: A + 'intersaison.js --cats=gp,stock,gt,kart --seasons=6', t: 900 },
    { n: 'patron', c: A + 'patron.js', t: 900 },
    { n: 'histoire', c: H + 'story.js', t: 900 },
    { n: 'equilibre', c: H + 'equilibre.js', t: 1500, long: 1 }
  ],
  qg: [
    { n: 'patron-ui', c: A + 'patron-ui.js --shots=%c', t: 600 },
    { n: 'ecuries', c: A + 'ecuries.js --out=%c', t: 600 },
    { n: 'bureau', c: H + 'bureau.js --out=%c', t: 600 },
    { n: 'ecurie', c: H + 'ecurie.js --out=%c', t: 600 },
    { n: 'weekend', c: H + 'weekend.js --skip=C,D', t: 1500 },
    { n: 'weekend-simule', c: H + 'weekend.js --skip=A,B', t: 900 }
  ],
  categories: [
    { n: 'disciplines-1', c: H + 'disciplines.js --out=%c --level=4 --sec=6 --part=1/2', t: 900 },
    { n: 'disciplines-2', c: H + 'disciplines.js --out=%c --level=4 --sec=6 --part=2/2', t: 900 },
    { n: 'numeros-1', c: A + 'numeros.js --shots=%c --part=1/2', t: 600 },
    { n: 'numeros-2', c: A + 'numeros.js --shots=%c --part=2/2', t: 600 },
    { n: 'silhouettes', c: A + 'silhouettes.js', t: 600 }
  ],
  image: [
    { n: 'tribunes', c: A + 'tribunes.js', t: 600 },
    { n: 'garage', c: H + 'garage.js --shots=%c', t: 600 },
    { n: 'chevauchements', c: H + 'chevauchements.js --skip=A --tracks=road,vallon,short,kart1,rx1,sarthe,mont,city', t: 900 },
    { n: 'contexte', c: H + 'contexte.js --levels=3,4 --discs=kart:kart1,stock:short,gp:road --out=%c', t: 700 },
    { n: 'carrosserie', c: H + 'carrosserie.js', t: 1500, long: 1 },
    { n: 'chevauchements-tout', c: H + 'chevauchements.js', t: 3000, long: 1 },
    { n: 'reflets', c: H + 'reflets.js', t: 3000, long: 1 },
    { n: 'niveaux', c: H + 'niveaux.js', t: 1500, long: 1, seul: 1 },
    { n: 'contexte-max', c: H + 'contexte.js --levels=7 --discs=kart:kart1,stock:short', t: 900, long: 1 }
  ],
  enligne: [
    { n: 'en-ligne', c: H + 'en-ligne.js', t: 1200, seul: 1 },
    { n: 'synchro', c: H + 'synchro.js', t: 900, seul: 1 },
    { n: 'sauvegarde', c: H + 'sauvegarde.js', t: 600, seul: 1 },
    { n: 'anti-triche', c: H + 'anti-triche.js --skip=A,B', t: 1200, seul: 1 },
    { n: 'anti-triche-ia', c: H + 'anti-triche.js --skip=C,D', t: 2400, seul: 1, long: 1 }
  ]
};
const groups = arg('groupes', Object.keys(G).join(',')).split(','), only = arg('bancs', '').split(',').filter(Boolean);
for (const g of groups) if (!G[g]) { console.error('Groupe inconnu : ' + g + ' (' + Object.keys(G).join(', ') + ')'); process.exit(2); }
for (const n of only) if (!Object.values(G).flat().some((b) => b.n === n)) { console.error('Banc inconnu : ' + n); process.exit(2); }
const list = groups.flatMap((g) => G[g].map((b) => Object.assign({ g }, b))).filter((b) => (only.length ? only.includes(b.n) : LONG || !b.long));
if (arg('liste', '')) { for (const b of list) console.log(b.g.padEnd(10) + b.n.padEnd(20) + 'node tools/' + b.c + (b.long ? '   (long)' : '') + (b.seul ? '   (seul)' : '')); process.exit(0); }

const ROOT = path.join(__dirname, '..', '..'), live = new Set();
const BAD = /^\s*(ÉCHEC|FAIL)(?![A-ZÉ])/, WHY = /ÉCHEC|\bFAIL\b|À CORRIGER|pageerror|\bError\b/;
function run(b, k) {
  return new Promise((done) => {
    const cap = path.join(OUT, 'captures', b.n), a = b.c.replace('%c', cap).split(' '), file = path.join(OUT, b.n + (k ? '-essai' + (k + 1) : '') + '.txt'), t0 = Date.now();
    if (b.c.includes('%c')) fs.mkdirSync(cap, { recursive: true });
    const p = cp.spawn(process.execPath, [path.join(ROOT, 'tools', a[0])].concat(a.slice(1)), { cwd: OUT, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'] });          // cwd : un banc qui écrit « à côté de lui » n'écrit jamais dans le jeu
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
  let r, k = 0; for (; k < TRY; k++) { r = await run(b, k); if (r.ok) break; }
  Object.assign(b, r, { again: r.ok && k > 0 ? k + 1 : 0 });
  console.log((r.ok ? 'OK     ' : 'ÉCHEC  ') + b.g + ' · ' + b.n + ' (' + r.s + ' s)' + (b.again ? ' · au ' + b.again + 'e essai' : '') + r.why.concat(r.note).map((w) => '\n         ' + w).join(''));
  if (!r.ok && process.env.GITHUB_ACTIONS) console.log('::error title=Banc ' + b.n + '::' + (r.why[0] || 'code de sortie ' + r.code).replace(/[\r\n]/g, ' '));
}
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { for (const p of live) p.stop(); process.exit(130); });
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const t0 = Date.now(), q = list.filter((b) => !b.seul).sort((x, y) => y.t - x.t), alone = list.filter((b) => b.seul);
  await Promise.all(Array.from({ length: PAR }, async () => { while (q.length) await bench(q.shift()); }));
  for (const b of alone) await bench(b);
  const bad = list.filter((b) => !b.ok), md = ['## Bancs : ' + (bad.length ? bad.length + ' échec(s) sur ' + list.length : list.length + ' sur ' + list.length + ' passent') + ' · ' + groups.join(', ') + ' · ' + Math.round((Date.now() - t0) / 60000) + ' min', '',
    '| Banc | Verdict | Durée |', '|---|---|---|'].concat(list.map((b) => '| ' + b.n + ' | ' + (b.ok ? '✅' + (b.again ? ' au ' + b.again + 'e essai' : '') + b.note.map((w) => '<br>⚠️ ' + w.replace(/\|/g, '\\|')).join('') : '❌ ' + b.why.join('<br>').replace(/\|/g, '\\|')) + ' | ' + b.s + ' s |'), '', '');
  fs.writeFileSync(path.join(OUT, 'bilan.md'), md.join('\n')); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md.join('\n'));
  console.log('\n' + (bad.length ? bad.length + ' échec(s) : ' + bad.map((b) => b.n).join(', ') : 'TOUT PASSE') + ' · ' + list.length + ' bancs · ' + OUT); process.exit(bad.length ? 1 : 0);
})();

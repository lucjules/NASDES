// Temps de référence des circuits (lapRef, 15c-rules.js) face aux tours réels en course (audit 8, lot C) :
//   node tools/harness/races.js --disc=gp --laps=4 --max=40 --out=/tmp/courses.json
//   node tools/audit/tours-ref.js --races=/tmp/courses.json --laps=4
// lapRef sert aux durées de course (« 5 min »), aux minutes affichées, aux objectifs des sponsors et aux médailles du chrono.
// Rapport réf. / tour moyen de la course (départ arrêté compris, voiture du joueur en pilote automatique) : 1,04 à 1,24 sur les circuits
// de Grand Prix (médiane 1,12, déc. 2026). Hors de 0,95 à 1,3 : le circuit est à recaler (lapEst, ou lapCat pour le régler dans une autre discipline).
const L = require('../harness/lib.js'), fs = require('fs');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const file = arg('races', ''), laps = +arg('laps', 3);
if (!file) { console.error('--races=fichier.json (sortie de tools/harness/races.js --out=…) requis'); process.exit(1); }
const res = JSON.parse(fs.readFileSync(file, 'utf8')).filter((r) => r.finished && r.t > 0);
(async () => {
  const br = await L.browser();
  const { ctx, page } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) }, viewport: { width: 480, height: 270 }, timeout: 90000 });
  const refs = await page.evaluate((pairs) => pairs.map(([d, t]) => lapRef(t, d)), res.map((r) => [r.disc, r.tid]));
  const ks = [];
  res.forEach((r, i) => {
    const lap = r.t / laps, k = refs[i] / lap; ks.push(k);
    console.log(`${r.disc}:${r.tid}`.padEnd(20), `tour de course ${lap.toFixed(1)} s`.padStart(22), `réf ${refs[i].toFixed(1)} s`.padStart(11), `rapport ${k.toFixed(2)}`, k < 0.95 || k > 1.3 ? '← à recaler' : '');
  });
  const s = ks.slice().sort((a, b) => a - b);
  console.log(`\n${ks.length} courses · rapport médian ${s[s.length >> 1].toFixed(2)} · ${ks.filter((k) => k < 0.95 || k > 1.3).length} à recaler`);
  await ctx.close(); await br.close(); L.close();
})().catch((e) => { console.error(e); process.exit(1); });

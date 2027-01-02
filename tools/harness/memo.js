'use strict';
/* Mémoire des bancs sur GitHub (docs/TESTS-RAPIDES.md), lue par tout.js --plan et écrite par chaque machine.
   1. Un banc déjà passé du premier coup sur EXACTEMENT les mêmes fichiers n'est pas relancé (après une fusion, une branche à jour a déjà tout montré).
      « Les mêmes fichiers » : une empreinte de tout le dépôt sauf les textes (docs, .md) et les scripts des autres bancs ; au moindre doute, le banc est relancé.
   2. Les durées viennent des derniers passages, plus de la main : les machines finissent ensemble.
   3. Le nombre de machines suit ce qui est libre (GitHub en prête 20), en gardant RESERVE pour la mise en ligne du site.
   Une panne de l'API ne fait rien perdre : sans mémoire, tout est lancé, avec les durées écrites dans tout.js. Le passage du lundi et « complet » ignorent le point 1. */
const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..'), PARC = 20, RESERVE = 3, MIN = 6, PREFIXE = 'mesures-';
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const script = (b) => 'tools/' + b.c.split(' ')[0];

/* { commun, de(banc) } ; all : tous les bancs de tout.js (la liste ne compte pas dans l'empreinte commune, mais la ligne d'un banc compte dans la sienne) */
function empreintes(all) {
  const files = new Map(cp.execFileSync('git', ['-c', 'core.quotepath=off', 'ls-files', '-s'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 }).split('\n').filter(Boolean).map((l) => { const [a, f] = l.split('\t'); return [f, a.split(' ')[1]]; }));
  const lire = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), outils = [...files.keys()].filter((f) => /^tools\/.*\.js$/.test(f)).map((f) => [f, lire(f)]);
  const prete = (f) => { const n = path.basename(f, '.js'), re = new RegExp('require\\([^)\\n]*\\b' + n + '(\\.js)?[\'"`]'); return outils.some(([g, t]) => g !== f && re.test(t)); };          // un script lu par un autre compte pour tous
  const propres = new Set(all.map(script).filter((f) => !prete(f))), texte = (f) => /^docs\/|\.md$/.test(f);
  const moteur = lire('tools/harness/tout.js').split('function modifies(')[1] || lire('tools/harness/tout.js');          // comment un banc est lancé et jugé, sans la liste
  const commun = sha([...files].filter(([f]) => !texte(f) && !propres.has(f) && f !== 'tools/harness/tout.js').map((x) => x.join(' ')).join('\n') + moteur);
  const textes = [...files].filter(([f]) => texte(f));
  const de = (b) => { const t = lire(script(b)); return sha([commun, b.c, b.r || 0, b.t, files.get(script(b))].concat(textes.filter(([f]) => t.includes(path.basename(f))).map((x) => x.join(' '))).join('\n')); };          // un texte cité par le banc compte pour lui
  return { commun, de };
}

const api = (u, out) => cp.execFileSync('gh', ['api', 'repos/' + process.env.GITHUB_REPOSITORY + '/' + u], { encoding: out || 'utf8', maxBuffer: 1e8, timeout: 30000, stdio: ['ignore', 'pipe', 'pipe'] });
/* { passes : empreintes déjà vertes, durees : { banc: s } } */
function memoire(commun) {
  const tous = [1, 2].flatMap((p) => JSON.parse(api('actions/artifacts?per_page=100&page=' + p)).artifacts), moi = +process.env.GITHUB_REPOSITORY_ID;
  const bons = tous.filter((a) => a.name.startsWith(PREFIXE) && !a.expired && a.workflow_run && a.workflow_run.head_repository_id === moi);          // jamais ceux d'un autre dépôt : il pourrait les inventer
  const ici = bons.filter((a) => a.name.startsWith(PREFIXE + commun + '-')), lus = [...new Set(ici.concat(bons.slice(0, 30)))].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  const passes = new Set(), durees = {}, tmp = path.join(process.env.RUNNER_TEMP || require('os').tmpdir(), 'mesures.zip');
  for (const a of lus) {
    let m; try { fs.writeFileSync(tmp, api('actions/artifacts/' + a.id + '/zip', 'buffer')); m = JSON.parse(cp.execFileSync('unzip', ['-p', tmp], { encoding: 'utf8' })); } catch (e) { continue; }
    for (const n in m) { if (!(n in durees) && m[n].s > 0) durees[n] = m[n].s; if (m[n].ok && ici.includes(a)) passes.add(m[n].e); }
  }
  return { passes, durees };
}
/* machines libres : 20, moins tout ce qui tourne ou attend déjà, moins la réserve */
function libres() {
  const runs = ['in_progress', 'queued'].flatMap((s) => JSON.parse(api('actions/runs?per_page=50&status=' + s)).workflow_runs).filter((r) => String(r.id) !== process.env.GITHUB_RUN_ID);
  const pris = runs.reduce((t, r) => t + JSON.parse(api('actions/runs/' + r.id + '/jobs?per_page=100')).jobs.filter((j) => j.status !== 'completed').length, 0);
  return Math.max(MIN, PARC - RESERVE - pris);
}
const essaie = (f, sinon) => { try { return f(); } catch (e) { console.log('Mémoire des bancs illisible : ' + String(e.message || e).split('\n')[0]); return sinon; } };
module.exports = { empreintes, memoire, libres, essaie, PREFIXE };

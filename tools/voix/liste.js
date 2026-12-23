#!/usr/bin/env node
'use strict';
/* Liste des phrases à enregistrer : ouvre le jeu, demande à Dire.all (js/14d-voix.js) toutes les phrases dans les deux langues, et écrit
   tools/voix/phrases.json. À relancer quand un texte de la radio ou des commentateurs change, ou un nom de pilote ; envoyer ce fichier sur
   GitHub fabrique les enregistrements qui manquent (.github/workflows/voix.yml).
   Usage : node tools/voix/liste.js [--check]     --check : dit seulement si le fichier est à jour (code de sortie 1 sinon) */
const L = require('../harness/lib.js'), fs = require('fs'), path = require('path'), F = path.join(__dirname, 'phrases.json');
(async () => {
  const br = await L.browser(), out = {};
  for (const [k, lang] of [['fr', 1], ['en', 2]]) {
    const o = await L.open(br, 'menu=0&fixedres=1', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, lang }, meta: { tuto: 1 } }) } });
    out[k] = await o.page.evaluate(() => {
      const N = LIVERIES.map((l) => l[3]).concat(LAST_NAMES, ['Brandt', 'Ferrand', 'Delorme', 'Halden']);          // peloton, carrière, rivaux du mode Histoire
      return Dire.all([...new Set(N)]);
    });
    await o.ctx.close();
  }
  await br.close(); L.close();
  const s = '{\n' + Object.keys(out).map((k) => '"' + k + '": [\n' + out[k].map((x) => JSON.stringify([x.r, x.n, x.t])).join(',\n') + '\n]').join(',\n') + '\n}\n';
  const same = fs.existsSync(F) && fs.readFileSync(F, 'utf8') === s;
  for (const k in out) console.log(k + ' : ' + out[k].length + ' phrases, ' + out[k].reduce((a, x) => a + x.t.length, 0) + ' caractères');
  if (process.argv.includes('--check')) { console.log(same ? 'phrases.json à jour' : 'phrases.json PAS à jour'); process.exit(same ? 0 : 1); }
  if (!same) fs.writeFileSync(F, s); console.log(same ? 'inchangé' : 'écrit : ' + F);
})();

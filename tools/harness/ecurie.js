#!/usr/bin/env node
'use strict';
/* Banc du garage de l'écurie derrière l'accueil (finitions 6).
   Usage : node tools/harness/ecurie.js [--out=dossier]
   Vérifie, à partir de la sauvegarde de carrière des fixtures (Stock-car, #42, sous contrat chez Volta) changée de catégorie :
   - la voiture montrée est celle de la carrière (sa carrosserie et son numéro), aux couleurs de l'écurie sous contrat ;
   - l'enseigne porte le nom de l'écurie (même en fin de contrat, avant d'en signer un autre ; « OVALIA » sans carrière) ;
   - trois mécaniciens sont en place ;
   - l'ambiance suit la catégorie : paddock de nuit sous l'auvent (kart, catégories pour rire), atelier (ovales), usine (Grand Prix) ;
   - anglais : aucune clé manquante ; aucune erreur de page ; une capture par cas. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', '/tmp/ecurie-out');
const fails = [], ok = (c, msg) => { console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + msg); if (!c) fails.push(msg); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/saves-v4/carriere.json'), 'utf8'));

function save(cat, opts) {
  opts = opts || {};
  const s = JSON.parse(JSON.stringify(base));
  if (!cat) s.careers = []; else { const c = s.careers[0]; c.cat = cat; if (opts.free) c.contractLeft = 0; }
  if (opts.lang) s.opt.lang = opts.lang; s.meta.cmd = 2;          // « Nouvelles commandes » : message unique déjà traduit, tenu pour vu (comme menu-carriere.js)
  return JSON.stringify(s);
}
const CASES = [
  { id: 'stock', cat: 'stock', tier: 'shop', kind: 'stock', team: true },
  { id: 'kart', cat: 'kart', tier: 'paddock', kind: 'kart', team: true },
  { id: 'gp', cat: 'gp', tier: 'factory', kind: 'f1', team: true },
  { id: 'tondeuse-fin-de-contrat', cat: 'mower', tier: 'paddock', kind: 'mower', team: true, free: true },
  { id: 'sans-carriere', cat: null, tier: 'shop' },
  { id: 'anglais', cat: 'stock', tier: 'shop', kind: 'stock', team: true, lang: 2 },
];

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await L.browser();
  for (const k of CASES) {
    const { ctx, page, errs } = await L.open(br, 'fixedres=1&seed=4', { storage: { 'ovalia.save.v3': save(k.cat, k) }, viewport: { width: 1280, height: 720 } });
    await page.evaluate(() => { const m = document.getElementById('m2'); if (m) m.classList.remove('on'); });
    await page.waitForTimeout(1200);
    const r = await page.evaluate(() => {
      const G = NASDES.Game; for (let i = 0; i < 20; i++) G.render();
      const c = Save.careers()[0], info = Showroom.info(G), car = Showroom.car;
      return {
        tier: Showroom.tier, sig: Showroom.sig, name: info.name, team: c ? TEAMS[c.team].name : null,
        body: info.body, teamCol: c ? parseInt(TEAMS[c.team].col.slice(1), 16) : null,
        num: c && c.driver ? c.driver.num : null,
        crew: (Showroom.crew || []).filter((m) => m.root.visible).length, car: !!(car && car.parent), lang: I18N.lang,
        missing: [...I18N.missing],
      };
    });
    const t = '[' + k.id + '] ';
    ok(r.car, t + 'une voiture dans le garage');
    ok(r.tier === k.tier, t + 'ambiance ' + r.tier + ' (attendu ' + k.tier + ')');
    ok(r.crew >= 3, t + r.crew + ' mécaniciens');
    if (k.cat) {
      ok(r.sig.split('|')[2] === k.kind && r.sig.split('|')[3] === String(r.num), t + 'voiture de la carrière : ' + r.sig.split('|').slice(2, 4).join(' #'));
      ok(r.name === r.team && r.body === r.teamCol, t + 'enseigne et couleurs de l\'écurie : ' + r.name);
    } else ok(r.name === 'OVALIA', t + 'sans carrière : ' + r.name);
    if (k.lang) ok(r.lang === 'en' && r.missing.length === 0, t + 'anglais : aucune clé manquante ' + JSON.stringify(r.missing.slice(0, 12)));
    ok(errs.length === 0, t + 'aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 3).join(' | ') : ''));
    await page.screenshot({ path: path.join(out, k.id + '.png') });
    await ctx.close();
  }
  await br.close(); L.close();
  console.log(fails.length ? '\n' + fails.length + ' ÉCHEC(S)' : '\nTOUT PASSE');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

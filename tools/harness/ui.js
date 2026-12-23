#!/usr/bin/env node
'use strict';
/* Banc d'interface (méthode de l'audit 7) : depuis l'accueil, clique chaque bouton visible, puis chaque bouton de l'écran obtenu
   (profondeur 2, la page est rechargée avant chaque chemin). Relève les erreurs JavaScript et les boutons sans nom accessible.
   En anglais, relève aussi les textes sans traduction rencontrés (I18N.missing, refonte R16). Avec --mobile=1 (téléphone en paysage,
   écran tactile), chaque bouton est touché (touchscreen.tap) et non cliqué à la souris (refonte R16).
   Usage : node tools/harness/ui.js [--lang=fr|en] [--depth=2] [--mobile=1] [--save=fichier.json (sauvegarde à charger)]
          [--par=3 (chemins joués en même temps)] */
const L = require('./lib.js'), fs = require('fs');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const lang = arg('lang', 'fr'), depth = +arg('depth', 2), mobile = arg('mobile', '') === '1', saveFile = arg('save', ''), par = Math.max(1, +arg('par', 3));
const [PI, PN] = arg('part', '1/1').split('/').map(Number);          // --part=2/3 : un tiers des boutons de l'accueil et leurs sous-écrans (une machine par tiers)
const LIST = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return false; const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false; const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t) || t.contains(e)); };
  const els = [...document.querySelectorAll('[role=button],[role=tab],button,.btn')].filter(vis), seen = {};
  return els.map((e) => { const txt = (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40); const base = e.id ? '#' + e.id : txt; const k = base + '~' + (seen[base] = (seen[base] || 0) + 1); return { k, name: txt, id: e.id || '' }; });
};
async function clickKey(page, key) {
  return page.evaluate(([key]) => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width >= 2 && r.height >= 2 && getComputedStyle(e).visibility !== 'hidden'; };
    const els = [...document.querySelectorAll('[role=button],[role=tab],button,.btn')].filter(vis), seen = {};
    for (const e of els) { const txt = (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40); const base = e.id ? '#' + e.id : txt; const k = base + '~' + (seen[base] = (seen[base] || 0) + 1); if (k === key) { e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; } }
    return null;
  }, [key]).then(async (xy) => { if (!xy) return false; if (mobile) await page.touchscreen.tap(xy[0], xy[1]); else await page.mouse.click(xy[0], xy[1]); return true; });          // R16 : au téléphone, un vrai appui tactile
}
(async () => {
  let br = await L.browser(); const storage = saveFile ? { 'ovalia.save.v3': fs.readFileSync(saveFile, 'utf8') } : { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3 }, meta: { tuto: 1 } }) };
  const opts = { locale: lang === 'en' ? 'en-US' : 'fr-FR', storage, viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 720 }, touch: mobile, mobile };
  let clicks = 0, errors = [], unnamed = new Set(); const missing = new Map();
  let relance = null;
  async function run(path) {
    let ctx = null, errs = [];
    try {
      const o = await L.open(br, 'fixedres=1&online=local', opts); ctx = o.ctx; errs = o.errs; const page = o.page;
      await page.waitForTimeout(400);
      for (const k of path) { const ok = await clickKey(page, k); clicks++; if (!ok) { await ctx.close(); return null; } await page.waitForTimeout(250); }
      const list = await page.evaluate(LIST);
      for (const b of list) if (!b.name) unnamed.add(path.concat(b.k).join(' > '));
      for (const m of await page.evaluate(() => (typeof I18N !== 'undefined' && I18N.missing ? [...I18N.missing] : []))) if (!missing.has(m)) missing.set(m, path.join(' > ') || 'accueil');
      if (errs.length) errors.push({ path: path.join(' > '), errs: errs.slice(0, 3) });
      await ctx.close();
      return list;
    } catch (e) {          // la page s'est fermée (ou le navigateur a planté) pendant ce chemin : on le note et on continue
      errors.push({ path: path.join(' > '), errs: ['page fermée : ' + String(e && e.message || e).split('\n')[0]].concat(errs.slice(0, 2)) });
      try { if (ctx) await ctx.close(); } catch (e2) { /* déjà fermée */ }
      if (!br.isConnected()) { relance = relance || L.browser().then((b) => { br = b; relance = null; }); await relance; }          // un seul navigateur relancé, même si plusieurs chemins tombent ensemble
      return null;
    }
  }
  const top = await run([]);
  console.log('Accueil : ' + top.length + ' boutons');
  /* chaque chemin repart d'une page neuve : ils sont indépendants, donc joués à plusieurs à la fois (--par) */
  const pool = async (list, fn) => { const q = list.slice(), work = async () => { while (q.length) await fn(q.shift()); }; await Promise.all(Array.from({ length: par }, work)); };
  const deep = [];
  await pool(top.filter((b, i) => i % PN === PI - 1), async (b) => {
    const l1 = await run([b.k]); if (!l1) return;
    console.log(' ' + b.k + ' → ' + l1.length + ' boutons');
    if (depth > 1) for (const c of l1) if (!top.some((t) => t.k === c.k)) deep.push([b.k, c.k]);
  });
  await pool(deep, run);
  console.log('\nClics : ' + clicks + ' · chemins en erreur : ' + errors.length + ' · boutons sans nom : ' + unnamed.size);
  for (const e of errors.slice(0, 20)) console.log('ERREUR', e.path, '→', e.errs[0]);
  for (const u of [...unnamed].slice(0, 10)) console.log('SANS NOM', u);
  if (lang === 'en') { console.log('Textes sans traduction : ' + missing.size); for (const [m, w] of [...missing].slice(0, 40)) console.log('SANS TRADUCTION', JSON.stringify(m.slice(0, 100)), '←', w); }
  await br.close(); L.close();
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

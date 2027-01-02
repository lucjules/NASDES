'use strict';
/* =====================================================================
   INTERNATIONALISATION (français / anglais)
   Principe : le texte français du code sert de clé. T('Texte') renvoie la traduction anglaise si la langue est EN et si elle existe,
   sinon le texte d'origine. T('Tour {n}', { n: 3 }) remplace les {paramètres}. Les traductions sont dans js/00b-lang-en.js.
   ===================================================================== */
const I18N = { lang: 'fr', en: {}, orig: new WeakMap(), missing: new Set() };     // missing : clés sans traduction rencontrées en anglais (outil de contrôle)
function T(s, p) {
  const has = Object.prototype.hasOwnProperty.call(I18N.en, s);
  if (I18N.lang === 'en' && !has && /[A-Za-zÀ-ÿ]{3}/.test(s) && !(I18N.vals && I18N.vals.has(s))) I18N.missing.add(s);
  let r = I18N.lang === 'en' && has ? I18N.en[s] : s;
  if (p) r = r.replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? p[k] : m));
  return r;
}
const detectLang = () => { try { return /^fr/i.test(navigator.language || 'fr') ? 'fr' : 'en'; } catch (e) { return 'fr'; } };
/* texte statique de la page : on mémorise le français d'origine de chaque nœud texte, puis on le (re)traduit */
function translateDom(root) {
  const w = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (/\S/.test(n.nodeValue) && n.parentNode && !/^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentNode.nodeName) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
  const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
  for (const n of nodes) {
    let o = I18N.orig.get(n); if (o === undefined || (o.shown !== n.nodeValue)) o = { fr: n.nodeValue, shown: null };
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(o.fr), out = m[1] + T(m[2]) + m[3];
    n.nodeValue = out; o.shown = out; I18N.orig.set(n, o);
  }
  /* audit 7 : étiquettes des boutons sans texte (Retour, Zoom…) lues par les lecteurs d'écran : traduites aussi (elles restaient en français) */
  for (const el of (root || document.body).querySelectorAll('[aria-label]')) {
    let fr = el.getAttribute('data-afr'); const cur = el.getAttribute('aria-label');
    if (fr == null) { if (!I18N.en || !(cur in I18N.en)) continue; fr = cur; el.setAttribute('data-afr', fr); }
    else if (cur !== fr && cur !== T(fr) && cur !== (I18N.en && I18N.en[fr])) { el.removeAttribute('data-afr'); continue; }          // réécrite depuis : on n'y touche plus
    el.setAttribute('aria-label', T(fr));
  }
}
/* les phrases anglaises ne sont chargées que pour qui joue en anglais (00a-paquets.js). Celles que le jeu a déjà données lui-même restent les bonnes */
async function chargeAnglais() {
  if (Paquets.pret('en')) return; const avant = I18N.en; I18N.en = {}; await Paquets.charge('en'); Object.assign(I18N.en, avant); I18N.vals = null;
}
function setLang(l) {
  I18N.lang = l === 'en' ? 'en' : 'fr'; if (I18N.lang === 'en' && !I18N.vals) I18N.vals = new Set(Object.values(I18N.en)); document.documentElement.lang = I18N.lang;
  { const mf = document.querySelector('link[rel="manifest"]'); if (mf) mf.setAttribute('href', I18N.lang === 'en' ? 'manifest.en.webmanifest' : 'manifest.webmanifest'); }          // audit 6 : application installée en anglais aussi
  try { translateDom(document.body); document.title = T('OVALIA — Course automobile'); } catch (e) {}          // B59 : titre à jour (25 disciplines, pas que l'ovale)
}

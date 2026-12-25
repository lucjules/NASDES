'use strict';
/* Service worker : le jeu s'ouvre depuis sa copie, même hors ligne, et se met à jour en arrière-plan. Aucun numéro de version à écrire : à chaque
   ouverture, tous les fichiers sont redemandés au serveur et comparés à la copie. S'il y a du nouveau, une copie neuve et complète est faite à côté,
   puis elle prend la place de l'ancienne d'un coup, et la page est prévenue (js/17-pwa.js). Un fichier manque ou le réseau coupe : on garde l'ancienne.
   Un nouveau fichier du jeu s'ajoute ici, un par ligne (deux branches qui en ajoutent ne se gênent pas si elles les rangent à leur place).
   (cache: 'no-cache' : sinon la copie pouvait reprendre d'anciens fichiers gardés par le cache du navigateur, 10 min sur GitHub Pages) */
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'manifest.en.webmanifest',
  'css/style.css',
  'voix/fr.json',
  'voix/en.json',
  'vendor/three.min.js',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'js/00-i18n.js',
  'js/00b-lang-en.js',
  'js/00c-lang-en-2027.js',
  'js/00d-icones.js',
  'js/01-config.js',
  'js/02-utils.js',
  'js/02b-lieux.js',
  'js/03-track.js',
  'js/03b-pits.js',
  'js/04-world.js',
  'js/04f-pits.js',
  'js/04g-barriers.js',
  'js/04h-tribunes.js',
  'js/04i-enseignes.js',
  'js/04j-paille.js',
  'js/04k-depart.js',
  'js/04c-scenery.js',
  'js/04d-look.js',
  'js/04e-gfx.js',
  'js/04b-phys.js',
  'js/05-car.js',
  'js/05b-mech.js',
  'js/05c-bodies.js',
  'js/05d-livery.js',
  'js/05e-content.js',
  'js/05f-gp.js',
  'js/05g-cats2.js',
  'js/05h-tracks3.js',
  'js/05i-tracks4.js',
  'js/05j-karts.js',
  'js/05k-circuits5.js',
  'js/05l-ponts.js',
  'js/05m-reel.js',
  'js/05y-epoques.js',
  'js/05z-trains.js',
  'js/05z-sports.js',
  'js/05n-finition.js',
  'js/05o-pieces.js',
  'js/05p-paysage.js',
  'js/05q-circuits6.js',
  'js/05r-circuits7.js',
  'js/05s-circuits8.js',
  'js/05s-modeles.js',
  'js/05t-stockcar.js',
  'js/05t-kart.js',
  'js/05u-epoques.js',
  'js/05u-monoplaces.js',
  'js/05u-fermees.js',
  'js/05v-terre.js',
  'js/05w-endurance.js',
  'js/05x-terre-fermees.js',
  'js/06-fx.js',
  'js/06b-night.js',
  'js/06c-figures.js',
  'js/06d-public.js',
  'js/06e-mecanos.js',
  'js/06f-garage.js',
  'js/07-pit.js',
  'js/08-input.js',
  'js/09-camera.js',
  'js/09b-replay.js',
  'js/10-ai.js',
  'js/10b-ligne.js',
  'js/11-assist.js',
  'js/12-save.js',
  'js/13-career.js',
  'js/13b-meta.js',
  'js/13c-career2.js',
  'js/13d-cats.js',
  'js/13e-catcareer.js',
  'js/13f-career4.js',
  'js/13g-pilote.js',
  'js/13h-recit.js',
  'js/13i-dev.js',
  'js/13j-concepts.js',
  'js/13k-intersaison.js',
  'js/13l-ecuries.js',
  'js/13m-patron.js',
  'js/13n-argent.js',
  'js/14-sound.js',
  'js/14b-audio2.js',
  'js/14c-moteurs.js',
  'js/14d-musique.js',
  'js/14d-voix.js',
  'js/15-game.js',
  'js/15b-meta-ui.js',
  'js/15c-rules.js',
  'js/15d-career-ui.js',
  'js/15e-modes.js',
  'js/15f-duo.js',
  'js/15g-ui.js',
  'js/15h-menus.js',
  'js/15i-quick.js',
  'js/15j-career3.js',
  'js/15k-careerlife.js',
  'js/15l-ambiance.js',
  'js/15m-perf.js',
  'js/15n-race.js',
  'js/15o-rules2.js',
  'js/15p-cats2.js',
  'js/15q-custom.js',
  'js/15r-tracks3.js',
  'js/15s-pitlife.js',
  'js/15t-tracks4.js',
  'js/15u-ui3.js',
  'js/15v-career4.js',
  'js/15w-modes3.js',
  'js/15x-editor.js',
  'js/15y-a11y.js',
  'js/15z-incidents.js',
  'js/15za-joueur.js',
  'js/15zb-vehicules.js',
  'js/15zc-decor.js',
  'js/15zd-modes.js',
  'js/15ze-editor2.js',
  'js/15zf-extras.js',
  'js/15zg-phone.js',
  'js/15zh-details.js',
  'js/15zj-strategie.js',
  'js/15zk-finitions.js',
  'js/15zl-accueil.js',
  'js/15zm-rendu2.js',
  'js/15zn-matieres.js',
  'js/15zo-karting.js',
  'js/15zp-histoire-acte1.js',
  'js/15zq-histoire.js',
  'js/15zr-physique2.js',
  'js/15zs-ingenieur.js',
  'js/15zt-voie-ovale.js',
  'js/15zu-ovales.js',
  'js/15zv-voie-vitesse.js',
  'js/15zw-monoplaces.js',
  'js/15zwb-route.js',
  'js/15zx-terre.js',
  'js/15zy-embranchement.js',
  'js/15zz-endurance.js',
  'js/15zza-voie-endurance.js',
  'js/15zzb-classement.js',
  'js/15zzc-mfd.js',
  'js/15zzd-radio.js',
  'js/15zze-weekend.js',
  'js/15zzf-pilote.js',
  'js/15zzg-nav.js',
  'js/15zzh-tele.js',
  'js/15zzi-temps-forts.js',
  'js/15zzj-garage.js',
  'js/15zzk-robustesse.js',
  'js/15zzl-flashback.js',
  'js/15zzm-schema.js',
  'js/15zzn-stands.js',
  'js/15zzo-zones.js',
  'js/15zzp-ombres.js',
  'js/15zzq-ultrabas.js',
  'js/15zzr-souris.js',
  'js/15zzs-enligne.js',
  'js/15zzt-classements.js',
  'js/15zzu-reseau.js',
  'js/15zzv-salon.js',
  'js/15zzw-comptes.js',
  'js/15zzwb-sauvegarde.js',
  'js/15zzx-menus.js',
  'js/15zzy-qualifs.js',
  'js/15zzyb-chassis.js',
  'js/15zzyc-developpement.js',
  'js/15zzz-arbitre.js',
  'js/15zzzb-lieux.js',
  'js/15zzzc-intersaison.js',
  'js/15zzzd-ecurie.js',
  'js/15zzze-coach.js',
  'js/15zzze-trophees.js',
  'js/15zzzf-journal.js',
  'js/15zzzg-defi.js',
  'js/15zzzh-modes4.js',
  'js/15zzzi-argent.js',
  'js/15zzzi-kartfun.js',
  'js/16-main.js',
  'js/17-pwa.js',
  'fonts/barlow-condensed-latin-700-normal.woff2',
  'fonts/barlow-condensed-latin-800-normal.woff2',
  'fonts/barlow-condensed-latin-800-italic.woff2',
  'fonts/barlow-latin-400-normal.woff2',
  'fonts/barlow-latin-500-normal.woff2',
  'fonts/barlow-latin-600-normal.woff2',
  'fonts/barlow-latin-700-normal.woff2'
];
/* le registre dit quelle copie est la bonne ; il est relu à chaque réveil du service worker */
const REGISTRE = 'ovalia-registre', MARQUE = 'copie-en-cours';
let nom = null, travail = null;
const copie = async () => { if (!nom) { const r = await (await caches.open(REGISTRE)).match(MARQUE); nom = r ? await r.text() : null; } return nom; };
const pareils = (a, b) => { const x = new Uint8Array(a), y = new Uint8Array(b); if (x.length !== y.length) return false; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; return true; };
/* chaque fichier est lu en entier tout de suite : des réponses laissées ouvertes occupent les connexions du navigateur, et les suivantes n'arrivent jamais */
async function lire(u) {
  const r = await fetch(u, { cache: 'no-cache', credentials: 'same-origin' }); if (!r.ok) return null;
  const corps = await r.arrayBuffer(), headers = new Headers(r.headers); headers.delete('content-encoding'); headers.delete('content-length'); return { u, corps, headers };
}
const memeMarque = (a, b) => { const k = a.headers.get('etag'); return !!k && k === b.get('etag'); };
async function mettreAJour() {
  const vieux = await copie(), C = vieux ? await caches.open(vieux) : null, abs = (u) => new URL(u, self.registration.scope).href, base = FILES.map(abs);
  const plus = C ? (await C.keys()).map((r) => r.url).filter((u) => !base.includes(u)) : [];          // ce que le jeu a chargé en plus de la liste (voix enregistrées)
  const lots = await Promise.all(base.concat(plus).map(async (u) => { const l = await lire(u); if (!l && base.includes(u)) throw new Error('absent : ' + u); return l; }));
  let neuf = !C;
  if (C) for (const l of lots) { if (neuf) break; if (!l) { neuf = true; break; } const a = await C.match(l.u); if (!a || (!memeMarque(a, l.headers) && !pareils(await a.arrayBuffer(), l.corps))) neuf = true; }
  if (!neuf) return false;
  const n = 'ovalia-' + Date.now().toString(36), N = await caches.open(n);
  try { await Promise.all(lots.map((l) => l && N.put(l.u, new Response(l.corps, { headers: l.headers })))); } catch (e) { await caches.delete(n); throw e; }          // plus de place : on garde l'ancienne copie
  await (await caches.open(REGISTRE)).put(MARQUE, new Response(n)); nom = n;
  for (const k of await caches.keys()) if (k !== n && k !== REGISTRE) await caches.delete(k);
  return !!C;
}
const verifier = () => travail || (travail = mettreAJour().finally(() => { travail = null; }));
self.addEventListener('install', (e) => { e.waitUntil(verifier().then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
/* la page, une fois ouverte, demande s'il y a du nouveau */
self.addEventListener('message', (e) => { if (e.data === 'verifier') e.waitUntil(verifier().then((neuf) => { if (neuf) return self.clients.matchAll().then((l) => l.forEach((c) => c.postMessage('nouvelle-version'))); }).catch(() => {})); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  /* une page ouverte avec des paramètres (?utm_source=…, ?fixedres=1, lien partagé) doit aussi marcher hors ligne : pour les pages seulement, on ignore la partie « ? » */
  const nav = e.request.mode === 'navigate';
  e.respondWith((async () => {
    let n = await copie(); if (n && !(await caches.has(n))) { nom = null; n = await copie(); }
    const C = n ? await caches.open(n) : null, hit = C && await C.match(e.request, nav ? { ignoreSearch: true } : undefined); if (hit) return hit;
    const r = await fetch(e.request); if (C && r.status === 200 && !nav && !new URL(e.request.url).search) e.waitUntil(C.put(e.request, r.clone()).catch(() => {}));
    return r;
  })());
});

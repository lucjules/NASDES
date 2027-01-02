'use strict';
/* Service worker : le jeu s'ouvre depuis sa copie, même hors ligne, et se met à jour en arrière-plan. Aucun numéro de version à écrire.
   À chaque ouverture, chaque fichier est d'abord demandé en HEAD (en-têtes seulement, sans le corps) et comparé à la copie
   (ETag, sinon Last-Modified + taille) : seuls les fichiers changés ou nouveaux sont téléchargés en entier. Avant, les ~280
   fichiers (plus de 10 Mio) repartaient en entier à chaque ouverture. Si le serveur ne sait pas répondre en HEAD ou ne donne
   aucun repère, on retombe sur l'ancien comportement pour ce fichier (téléchargement + comparaison du corps).
   S'il y a du nouveau, une copie neuve est faite à côté (inchangés recopiés de l'ancienne), sa complétude est
   vérifiée fichier par fichier, puis le registre bascule d'un coup sur elle (atomique : jamais un mélange de deux
   versions servi depuis le cache) et la page est prévenue (js/17-pwa.js). Un fichier du jeu manque ou le réseau coupe : on
   garde l'ancienne copie entière et la page est prévenue de l'échec (elle peut réessayer) — avant, l'échec était silencieux.
   Les fichiers en plus de la liste (voix téléchargées) suivent la même vérification ; un extra disparu du serveur (404) est
   retiré de la copie au lieu de bloquer la mise à jour.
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
  'js/00-chargement.js',
  'js/00-i18n.js',
  'js/00a-paquets.js',
  'js/00b-lang-en.js',
  'js/00c-lang-en-2027.js',
  'js/00d-icones.js',
  'js/01-config.js',
  'js/02-utils.js',
  'js/02b-lieux.js',
  'js/02c-miroir.js',
  'js/03-track.js',
  'js/03b-pits.js',
  'js/04a-marques.js',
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
  'js/05ca-conduite.js',
  'js/05d-livery.js',
  'js/05db-logos.js',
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
  'js/05zt-tours.js',
  'js/05zu-sols.js',
  'js/05n-finition.js',
  'js/05o-pieces.js',
  'js/05p-paysage.js',
  'js/05pa-arbres.js',
  'js/05pb-decors.js',
  'js/05q-circuits6.js',
  'js/05r-circuits7.js',
  'js/05s-circuits8.js',
  'js/05sa-grands-traces.js',
  'js/05s-modeles.js',
  'js/05sx-fiche.js',
  'js/05sb-salles.js',
  'js/05sc-etages.js',
  'js/05sd-serre-hangar.js',
  'js/05sd-traces.js',
  'js/05se-versions.js',
  'js/05sf-vivant.js',
  'js/05sg-circuits-fous.js',
  'js/05sh-lieux-fous.js', 'js/05si-lieux-fous-2.js', 'js/05sj-lieux-fous-3.js', 'js/05sk-lieux-fous-4.js', 'js/05sl-lieux-fous-5.js',
  'js/05t-stockcar.js',
  'js/05t-kart.js',
  'js/05u-epoques.js',
  'js/05u-monoplaces.js',
  'js/05u-fermees.js',
  'js/05v-terre.js',
  'js/05va-lourds.js',
  'js/05w-endurance.js',
  'js/05x-terre-fermees.js',
  'js/05xa-epoques-fermees.js',
  'js/05xb-epoques-tourisme.js',
  'js/06-fx.js',
  'js/06b-night.js',
  'js/06c-figures.js',
  'js/06d-public.js',
  'js/06e-mecanos.js',
  'js/06f-garage.js',
  'js/06l-locaux.js',
  'js/06m-paddock.js',
  'js/06g-perso.js',
  'js/06h-gestes.js',
  'js/06i-tenues.js',
  'js/06m-plateau.js',
  'js/06n-lieux-kart.js',
  'js/06o-lieux-sports.js',
  'js/06p-lieux-familles.js',
  'js/06j-profils.js',
  'js/06l-proches.js',
  'js/06k-pilotes.js',
  'js/06m-fete.js',
  'js/06n-fete-lieux.js',
  'perso/chaussures.webp',
  'perso/cheveux-afro.webp',
  'perso/cheveux-chignon.webp',
  'perso/cheveux-court.webp',
  'perso/cheveux-epais.webp',
  'perso/cheveux-long.webp',
  'perso/cheveux-peigne.webp',
  'perso/cheveux-queue.webp',
  'perso/cheveux-ras.webp',
  'perso/corps.bin',
  'perso/peau-age.webp',
  'perso/peau-agee.webp',
  'perso/peau-asie.webp',
  'perso/peau-asief.webp',
  'perso/peau-clair.webp',
  'perso/peau-claire.webp',
  'perso/peau-noir.webp',
  'perso/peau-noire.webp',
  'perso/plis.webp',
  'js/07-pit.js',
  'js/08-input.js',
  'js/08b-doigt.js',
  'js/08b-volant.js',
  'js/09-camera.js',
  'js/09b-replay.js',
  'js/09c-plafonds.js',
  'js/09d-photo.js',
  'js/10-ai.js',
  'js/10b-ligne.js',
  'js/11-assist.js',
  'js/11b-trajectoire.js',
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
  'js/13o-temps.js',
  'js/13p-epreuves.js',
  'js/13p-moteurs.js',
  'js/13q-toi.js',
  'js/13r-compteurs.js',
  'js/13s-local.js',
  'js/13t-niveau.js',
  'js/13u-palmares.js',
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
  'js/15i1-parcours.js',
  'js/15j-career3.js',
  'js/15k-careerlife.js',
  'js/15l-ambiance.js',
  'js/15m-perf.js',
  'js/15n-race.js',
  'js/15o-rules2.js',
  'js/15p-cats2.js',
  'js/15q-custom.js',
  'js/15q1-kits.js',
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
  'js/15zfa-podium.js',
  'js/15zfb-arrivees.js',
  'js/15zfc-arrivees-circuit.js',
  'js/15zfd-arrivees-routes.js',
  'js/15zfe-arrivees-ovales.js',
  'js/15zff-arrivees-terre.js',
  'js/15zfg-arrivees-spectacle.js',
  'js/15zg-phone.js',
  'js/15zh-details.js',
  'js/15zj-strategie.js',
  'js/15zjb-previsions.js',
  'js/15zk-finitions.js',
  'js/15zl-accueil.js',
  'js/15zm-rendu2.js',
  'js/15zn-matieres.js',
  'js/15zo-karting.js',
  'js/15zp-histoire-acte1.js',
  'js/15zq-histoire.js',
  'js/15zqa-scenes3d.js',
  'js/15zqb-recits-sports.js',
  'js/15zqc-recits-familles.js',
  'js/15zr-physique2.js',
  'js/15zs-ingenieur.js',
  'js/15zt-voie-ovale.js',
  'js/15zu-ovales.js',
  'js/15zv-voie-vitesse.js',
  'js/15zw-monoplaces.js',
  'js/15zwb-route.js',
  'js/15zwc-espoirs.js',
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
  'js/15zzha-grille.js',
  'js/15zzhb-grilles.js',
  'js/15zzi-temps-forts.js',
  'js/15zzj-garage.js',
  'js/15zzj1-mesvoitures.js',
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
  'js/15zzyc-box.js',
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
  'js/15zzzi1-moteur-fun.js',
  'js/15zzzi2-arene-fun.js',
  'js/15zzzi3-objets-fun.js',
  'js/15zzzj-direction.js',
  'js/15zzzk-place.js',
  'js/15zzzk-soiree.js',
  'js/15zzzl-comptoir.js',
  'js/15zzzl-pause.js',
  'js/15zzzm-jours.js',
  'js/15zzzn-avant.js',
  'js/15zzzn-epreuves.js',
  'js/15zzzo-creation.js',
  'js/15zzzp-bilan.js',
  'js/15zzzq-hiver.js',
  'js/15zzzq-local.js',
  'js/15zzzr-ambiances.js',
  'js/15zzzn-vues.js',
  'js/15zzzo-replays.js',
  'js/15zzzs-fun2.js',
  'js/15zzzsa-report.js',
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
let nom = null, travail = null, dernierEtat = null;
const copie = async () => { if (!nom) { const r = await (await caches.open(REGISTRE)).match(MARQUE); nom = r ? await r.text() : null; } return nom; };
const pareils = (a, b) => { const x = new Uint8Array(a), y = new Uint8Array(b); if (x.length !== y.length) return false; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; return true; };
/* chaque fichier téléchargé est lu en entier tout de suite : des réponses laissées ouvertes occupent les connexions du navigateur */
async function lire(u) {
  const r = await fetch(u, { cache: 'no-cache', credentials: 'same-origin' }); if (!r.ok) return null;
  const corps = await r.arrayBuffer(), headers = new Headers(r.headers); headers.delete('content-encoding'); headers.delete('content-length'); return { u, corps, headers };
}
/* repère de version d'une réponse : ETag si présent, sinon Last-Modified + taille. null = aucun repère fiable. */
const repere = (h) => { const e = h && h.get('etag'); if (e) return 'e:' + e; const m = h && h.get('last-modified'), n = h && h.get('content-length'); return m && n ? 'm:' + m + ':' + n : null; };
/* HEAD : les en-têtes sans le corps. Rend { absent } (404/410), { repere } ou null (HEAD refusé/inutile : repli GET). */
async function sonder(u) {
  try {
    const r = await fetch(u, { method: 'HEAD', cache: 'no-cache', credentials: 'same-origin' });
    if (r.status === 404 || r.status === 410) return { absent: true };
    if (!r.ok) return null;
    const k = repere(r.headers); return k ? { repere: k } : null;
  } catch (e) { return null; }
}
/* au plus 8 demandes à la fois : 280 d'un coup saturaient les connexions et la batterie */
async function enLots(liste, fn) {
  const out = new Array(liste.length); let i = 0;
  const ouvrier = async () => { while (i < liste.length) { const k = i++; out[k] = await fn(liste[k]); } };
  await Promise.all(Array.from({ length: Math.min(8, liste.length) }, ouvrier));
  return out;
}
async function mettreAJour() {
  const vieux = await copie(), C = vieux ? await caches.open(vieux) : null, abs = (u) => new URL(u, self.registration.scope).href, base = FILES.map(abs);
  const plus = C ? (await C.keys()).map((r) => r.url).filter((u) => !base.includes(u)) : [];          // ce que le jeu a chargé en plus de la liste (voix enregistrées)
  const tout = base.map((u) => ({ u, extra: false })).concat(plus.map((u) => ({ u, extra: true })));
  let telecharges = 0, sondes = 0;
  const lots = await enLots(tout, async ({ u, extra }) => {
    const ancien = C ? await C.match(u) : null;
    if (ancien) {
      const s = await sonder(u); sondes++;
      if (s && s.absent) { if (extra) return { u, retire: true }; throw new Error('absent : ' + u); }
      if (s && s.repere && s.repere === repere(ancien.headers)) return { u, garde: ancien };
    }
    const l = await lire(u); telecharges++;
    if (!l) {
      if (extra && ancien) return { u, garde: ancien };          // extra injoignable : on garde la copie, la mise à jour du jeu continue
      if (extra) return { u, retire: true };
      throw new Error('absent : ' + u);
    }
    if (ancien && repere(ancien.headers) && repere(ancien.headers) === repere(l.headers)) return { u, garde: ancien };
    if (ancien && pareils(await ancien.clone().arrayBuffer(), l.corps)) return { u, garde: ancien, headers: l.headers };
    return l;
  });
  let neuf = !C;
  for (const l of lots) if (!l.garde || l.headers) { neuf = true; break; }          // en-têtes seuls changés : basculer aussi, sinon ce fichier est retéléchargé à chaque ouverture
  dernierEtat = { at: Date.now(), fichiers: base.length, extras: plus.length, sondes, telecharges, neuf };
  if (!neuf) return false;
  const n = 'ovalia-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8), N = await caches.open(n);
  try {
    await enLots(lots, async (l) => {
      if (l.retire) return;
      if (l.garde) await N.put(l.u, l.headers ? new Response(await l.garde.clone().arrayBuffer(), { headers: l.headers }) : l.garde.clone());
      else await N.put(l.u, new Response(l.corps, { headers: l.headers }));
    });
    /* extras arrivés dans l'ancienne copie pendant la construction (voix téléchargée entre-temps) : les reprendre,
       sinon la bascule les perdait */
    if (C) { const deja = new Set(lots.map((l) => l.u));
      for (const r of await C.keys()) if (!deja.has(r.url)) { const v = await C.match(r.url); if (v) await N.put(r.url, v.clone()); } }
    /* complétude vérifiée AVANT la bascule : chaque fichier attendu est présent et lisible dans la copie neuve.
       Un put silencieusement incomplet (quota, éviction) ne doit jamais devenir la copie de référence. */
    const attendus = lots.filter((l) => !l.retire).map((l) => l.u), presents = new Set((await N.keys()).map((r) => r.url));
    for (const u of attendus) if (!presents.has(u) || !(await N.match(u))) throw new Error('copie incomplète : ' + u);
  } catch (e) { await caches.delete(n); throw e; }          // plus de place / copie incomplète : on garde l'ancienne copie entière
  await (await caches.open(REGISTRE)).put(MARQUE, new Response(n)); nom = n;          // bascule atomique du registre
  for (const k of await caches.keys()) if (k !== n && k !== REGISTRE) await caches.delete(k);          // ancienne copie + orphelines d'une bascule interrompue
  return !!C;
}
const verifier = () => travail || (travail = mettreAJour().finally(() => { travail = null; }));
const prevenir = (msg) => self.clients.matchAll().then((l) => l.forEach((c) => c.postMessage(msg)));
self.addEventListener('install', (e) => { e.waitUntil(verifier().then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
/* la page, une fois ouverte, demande s'il y a du nouveau, ou l'état de la copie hors ligne (Réglages → Partie) */
self.addEventListener('message', (e) => {
  if (e.data === 'verifier') e.waitUntil(verifier().then((neuf) => prevenir(neuf ? 'nouvelle-version' : 'a-jour')).catch(() => prevenir('maj-echec')));          // a-jour : la page ne le dit que si le joueur a demandé la vérification
  else if (e.data === 'etat' && e.ports && e.ports[0]) {
    e.waitUntil((async () => {
      const n = await copie(); let fichiers = 0, voix = 0;
      if (n) for (const r of await (await caches.open(n)).keys()) { fichiers++; if (r.url.includes('/voix/')) voix++; }
      e.ports[0].postMessage({ copie: !!n, fichiers, voix, dernier: dernierEtat });
    })());
  }
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  /* une page ouverte avec des paramètres (?utm_source=…, ?fixedres=1, lien partagé) doit aussi marcher hors ligne : pour les pages seulement, on ignore la partie « ? » */
  const nav = e.request.mode === 'navigate';
  e.respondWith((async () => {
    let n = await copie(); if (n && !(await caches.has(n))) { nom = null; n = await copie(); }
    /* ne jamais caches.open() une copie disparue : cela la recréait vide sous son ancien nom (orpheline jamais nettoyée) */
    const C = n && (await caches.has(n)) ? await caches.open(n) : null, hit = C && await C.match(e.request, nav ? { ignoreSearch: true } : undefined); if (hit) return hit;
    const r = await fetch(e.request);
    /* extra rangé seulement si cette copie est toujours la référence (une bascule entre-temps l'aurait effacée) */
    if (C && r.status === 200 && !nav && !new URL(e.request.url).search)
      e.waitUntil((async () => { if ((await copie()) === n && (await caches.has(n))) await C.put(e.request, r.clone()); })().catch(() => {}));
    return r;
  })());
});

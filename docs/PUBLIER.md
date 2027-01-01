# Publier OVALIA gratuitement

OVALIA est un **site statique** (aucun build) **plus un service en ligne** :
comptes, amis, présence, salons, classements et sauvegarde en ligne passent
par un projet **Supabase** (voir [`../supabase/EN-LIGNE.md`](../supabase/EN-LIGNE.md)),
et les courses en ligne se jouent en direct entre navigateurs (WebRTC, avec
des serveurs STUN de Google et Cloudflare). Héberger le jeu, c'est héberger
le contenu du dépôt (`index.html`, `css/`, `js/`, `vendor/`, `fonts/`,
`icons/`, `perso/`, `voix/`, les manifestes, `sw.js`) ; le jeu s'installe
comme une application (PWA) et le jeu de base fonctionne **hors ligne**
après la première visite (voix à la demande, en ligne = Internet requis).

## Option 1 — GitHub Pages (la plus simple)
1. Dépôt GitHub → **Settings → Pages**.
2. *Source* : « Deploy from a branch », branche `main`, dossier `/ (root)` → **Save**.
3. Au bout d'une minute, le jeu est en ligne sur `https://<compte>.github.io/<dépôt>/`.
Le fichier `.nojekyll` (déjà présent) évite que GitHub traite les fichiers à sa façon.

## Option 2 — Netlify, Cloudflare Pages, Vercel
Glisser-déposer le dossier du projet (Netlify Drop) ou connecter le dépôt : *build command* vide, *publish directory* = racine.

## Option 3 — itch.io
Zipper le contenu du dépôt (avec `index.html` **à la racine du zip**), créer un projet de type *HTML*, cocher « This file will be played in the browser ».

## Après chaque mise à jour
Le service worker garde les fichiers en cache. Rien à changer à la main : à chaque ouverture, le jeu sonde ses fichiers en `HEAD`, ne retélécharge que les changés, et propose la nouvelle version ; si la vérification échoue, un bandeau le dit avec un bouton Réessayer. Si tu ajoutes un fichier `js/…`, ajoute-le aussi à la liste `FILES` de `sw.js` (et à `index.html`).

## Installer sur téléphone / PC
- **Android (Chrome)** : menu ⋮ → « Installer l'application » (ou bandeau automatique).
- **iPhone (Safari)** : Partager → « Sur l'écran d'accueil » (pas de vrai plein écran navigateur sur iPhone, et l'inclinaison redemande son autorisation à chaque ouverture).
- **PC (Chrome / Edge)** : icône d'installation dans la barre d'adresse.
Le jeu est servi en HTTPS par tous les hébergeurs ci-dessus, ce qui est **obligatoire** pour le service worker (sur `file://` il fonctionne mais sans installation ni mode hors ligne).

## Avant de publier : à vérifier toi-même
- **Nom « OVALIA »** : disponibilité **non vérifiée** (INPI / EUIPO / WIPO Global Brand Database, recherche web, stores d'applications) — à faire avant d'en faire un nom public. Attention, le nom n'est pas défini à un seul endroit : `CFG.brand` (`js/01-config.js`), manifestes, `index.html`, README, clés `localStorage` (`ovalia.*`), codes de partage `OVT`/`OVG`, tables et fonctions Supabase `ovalia_*`, canaux Realtime. Renommer après publication casserait sauvegardes, codes partagés et comptes : trancher avant, garder les identifiants techniques stables si seul le nom affiché change.
- **Marques et évocations** : sponsors, écuries et pilotes sont inventés (recherche du nom exact seulement, pas une vérification juridique — `docs/SPONSORS.md`) ; disciplines et circuits « inspirés de » séries et lieux célèbres : revue des évocations les plus proches à faire.
- **Licences** : code du jeu sous MIT (`LICENSE`, choix à valider) ; éléments tiers dans [`../CREDITS.md`](../CREDITS.md) — Three.js (MIT), Tabler Icons (MIT), game-icons.net (CC BY 3.0), Barlow (OFL), corps MakeHuman (CC0), voix Supertonic (modèle OpenRAIL : **conditions d'usage des enregistrements à vérifier**). Il y a donc bien des assets externes ; ne pas annoncer le contraire.
- **Vie privée et public mineur** : le jeu **collecte des données** dès qu'il y a un compte ou une course en ligne (pseudo, présence, amis, temps, sauvegarde, adresse IP visible des autres joueurs en WebRTC) ; voir [`VIE-PRIVEE.md`](VIE-PRIVEE.md). Avant ouverture publique : compléter responsable/contact/durées de conservation, faire relire, et décider l'âge et l'accord parental visés. Le chat a un filtre, un blocage et un signalement côté client ; le signalement/blocage serveur, l'expiration des sessions et les codes de salon de 8 caractères sont ouverts par `docs/supabase/ovalia-5-moderation.sql` (**appliqué le 1er janvier 2027**, comme `ovalia-6` classements par mode ; `ovalia-7` rapports de bug pas encore). Pas de publicité.
- **En ligne** : projet Supabase **partagé avec Trackigami** (tables séparées, quotas/pannes/clé publique communs) — projet dédié recommandé avant ouverture publique. Pas de serveur TURN : certains réseaux fermés empêcheront les courses en ligne. Sessions : expiration 180 j / révocation fournies par le SQL de modération, appliqué le 1er janvier 2027 (à vérifier sur le vrai serveur).
- **Workflows GitHub** (à faire par le propriétaire du dépôt) : ajouter les nouveaux bancs/tests aux workflows si besoin, et retirer ou documenter l'étape `node tools/sw-version.js` de `.github/workflows/voix.yml` (le service worker actuel compare les contenus, sans numéro de version).
- **Tester sur de vrais appareils** : fps sur téléphone d'entrée de gamme (et en qualité haute : ombres et reflets), inclinaison (gyroscope), manette / volant, écran partagé avec deux manettes, voix de synthèse (très variable selon les navigateurs). La CI ne teste que Chromium en rendu logiciel.

## Paramètres d'URL utiles
`?menu=0` démarre directement une course · `?track=<identifiant>` force le circuit de la course rapide (tout identifiant de `TRACKS`, par ex. `short`, `inter`, `vallon`, `corniche`) · `?seed=7` graine de course (reproductible dans les conditions du banc de déterminisme, pas en général contre 29 voitures) · `?room=CODE` rejoint un salon (lien d'invitation) · `#defi=…` défi fantôme · `?online=off` coupe le jeu en ligne · `?debug=1` affiche les fps · `?fixedres=1` désactive la résolution adaptative · `?touch=1` force l'interface tactile.

## Couplage CSP ↔ serveur en ligne

La CSP d'`index.html` autorise en dur l'origine du projet Supabase actuel (HTTPS + WebSocket Realtime) et les serveurs STUN utilisés. Changer de projet Supabase, ajouter un TURN ou changer de domaine impose de mettre à jour cette CSP **dans le même déploiement**, sinon le jeu en ligne casse en silence côté navigateur. Vérifier après coup : connexion, présence, salon, sauvegarde.

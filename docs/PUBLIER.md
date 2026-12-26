# Publier OVALIA gratuitement

OVALIA est un site **statique** : aucun serveur, aucune base de données, aucun build. Il suffit d'héberger le contenu du dépôt (`index.html`, `css/`, `js/`, `vendor/`, `fonts/`, `icons/`, `manifest.webmanifest`, `sw.js`). Le jeu s'installe comme une application (PWA) et fonctionne **hors ligne** après la première visite.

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
Le service worker garde les fichiers en cache. Rien à changer à la main : à chaque ouverture, le jeu compare ses fichiers à ceux du serveur et propose la nouvelle version. Si tu ajoutes un fichier `js/…`, ajoute-le aussi à la liste `FILES` de `sw.js` (et à `index.html`).

## Installer sur téléphone / PC
- **Android (Chrome)** : menu ⋮ → « Installer l'application » (ou bandeau automatique).
- **iPhone (Safari)** : Partager → « Sur l'écran d'accueil ».
- **PC (Chrome / Edge)** : icône d'installation dans la barre d'adresse.
Le jeu est servi en HTTPS par tous les hébergeurs ci-dessus, ce qui est **obligatoire** pour le service worker (sur `file://` il fonctionne mais sans installation ni mode hors ligne).

## Avant de publier : à vérifier toi-même
- **Nom « OVALIA »** : vérifie la disponibilité (INPI / EUIPO / WIPO Global Brand Database, recherche web, stores d'applications) avant d'en faire un nom public. Le nom est défini à un seul endroit (`CFG.brand` dans `js/01-config.js`, + `manifest.webmanifest`, `index.html`, `README.md`).
- **Marques** : les noms de sponsors, d'écuries et de pilotes sont fictifs ; ne pas y mettre de marques réelles.
- **Licences** : Three.js r187 (MIT) est inclus dans `vendor/three.min.js` (regroupé en script classique, la mention de licence est en tête du fichier) ; les polices Barlow et Barlow Condensed (SIL Open Font License, texte dans `fonts/OFL.txt`) sont dans `fonts/` ; aucun autre asset externe (sons, formes et textures sont générés par le code).
- **Public mineur** (ados) : le jeu ne collecte aucune donnée et n'affiche aucune publicité. Les sauvegardes restent dans le navigateur (`localStorage`) — elles peuvent être exportées/importées depuis **Réglages → Général**.
- **Tester sur de vrais appareils** : fps sur téléphone d'entrée de gamme (et en qualité haute : ombres et reflets), inclinaison (gyroscope), manette / volant, écran partagé avec deux manettes, voix de synthèse (très variable selon les navigateurs).
- **Logos et marques de la livrée** : les 24 marques de sponsors (Zourka, Voltigou… liste dans `docs/SPONSORS.md`) sont inventées ; vérifie qu'aucune ne ressemble trop à une marque réelle avant publication.

## Paramètres d'URL utiles
`?menu=0` démarre directement une course · `?track=short|inter|super|roval|dirt|tri|eight|road` force le circuit de la course rapide · `?seed=7` course reproductible · `?debug=1` affiche les fps · `?fixedres=1` désactive la résolution adaptative · `?touch=1` force l'interface tactile.

# Audit anti-XSS — inventaire point par point (D54)

Généré par `node tools/audit-xss.js --write`. Le banc statique (`tools/harness/statique.js`, étape G) compare chaque puits HTML du jeu (`innerHTML`, `insertAdjacentHTML`, `outerHTML`) à la liste classée `tools/harness/xss-sinks.json` (empreinte du fichier + de la ligne) : tout puits nouveau, modifié ou disparu fait échouer le banc tant qu'il n'est pas relu et reclassé.

Classes : **vide** (effacement), **statique** (texte du jeu), **echappe** (`escH`/`esc` sur la ligne), **interne** (nombres, énumérations, HTML construit par le jeu), **relu** (nom/texte possiblement venu d'ailleurs sans `escH` visible, relu à la main avec raison).

Défenses associées : CSP `script-src 'self'` sans `unsafe-inline`/`unsafe-eval`, `object-src 'none'` ; puits interdits (`eval`, `document.write`, `new Function`, gestionnaires en ligne) ; `escH`/`netChatSan`/`netFilter` exercés sur charges d'injection par le banc G ; pseudos, chat, noms de fantômes/défis/circuits/écuries filtrés comme le chat à l'entrée ; toast et `textContent` pour les messages. Le jeton de session reste en `localStorage` : c'est pour cela que chaque puits est classé.

## Totaux

| Classe | Puits |
|---|---:|
| echappe | 19 |
| interne | 65 |
| relu | 19 |
| statique | 115 |
| **total** | **218** |

## Puits « relu » (à relire à chaque changement)

| Fichier:ligne | Raison |
|---|---|
| `js/15-game.js:1272` | division interne (nom et couleur du jeu) |
| `js/15b-meta-ui.js:61` | nom d'écurie : renommages nettoyés par Ecuries.clean (ni < > " ` { } & \) et filtrés comme le chat |
| `js/15b-meta-ui.js:90` | énumération interne du jeu, aucune donnée externe |
| `js/15b-meta-ui.js:92` | énumération interne du jeu, aucune donnée externe |
| `js/15e-modes.js:161` | mode spécial interne (nom et objectif du jeu) |
| `js/15e-modes.js:164` | mode spécial interne (nom et objectif du jeu) |
| `js/15e-modes.js:165` | objectif du jour construit par le jeu (m3Goal : nombres et libellés internes) |
| `js/15e-modes.js:168` | mode spécial interne (nom et objectif du jeu) |
| `js/15e-modes.js:170` | mode spécial interne (nom et objectif du jeu) |
| `js/15h-menus.js:234` | énumération interne du jeu, aucune donnée externe |
| `js/15u-ui3.js:418` | radio générée par le jeu (station et titre internes) |
| `js/15v-career4.js:133` | énumération interne du jeu, aucune donnée externe |
| `js/15zq-histoire.js:443` | portrait généré par le jeu (SVG/data-URL interne), nom en textContent à côté |
| `js/15zzo-zones.js:81` | zones tactiles : action interne énumérée, coordonnées numériques bornées |
| `js/15zzy-qualifs.js:564` | gommes : énumération interne (nom, lettre, couleur du jeu) |
| `js/15zzy-qualifs.js:568` | gommes : énumération interne (nom, lettre, couleur du jeu) |
| `js/15zzzc-intersaison.js:53` | noms échappés dans le constructeur appelé (standRows : escH sur chaque nom) |
| `js/15zzzc-intersaison.js:72` | division interne (nom et couleur du jeu) |
| `js/15zzze-trophees.js:299` | pastille trophées : icône interne + compteur numérique |

## Par fichier

| Fichier | vide | statique | echappe | interne | relu |
|---|---:|---:|---:|---:|---:|
| `js/09d-photo.js` | 0 | 0 | 0 | 1 | 0 |
| `js/15-game.js` | 0 | 13 | 0 | 5 | 1 |
| `js/15b-meta-ui.js` | 0 | 4 | 1 | 3 | 3 |
| `js/15c-rules.js` | 0 | 0 | 0 | 1 | 0 |
| `js/15d-career-ui.js` | 0 | 4 | 0 | 2 | 0 |
| `js/15e-modes.js` | 0 | 3 | 0 | 2 | 5 |
| `js/15g-ui.js` | 0 | 0 | 0 | 1 | 0 |
| `js/15h-menus.js` | 0 | 2 | 1 | 1 | 1 |
| `js/15i-quick.js` | 0 | 1 | 0 | 2 | 0 |
| `js/15j-career3.js` | 0 | 5 | 1 | 5 | 0 |
| `js/15k-careerlife.js` | 0 | 1 | 0 | 1 | 0 |
| `js/15p-cats2.js` | 0 | 0 | 0 | 1 | 0 |
| `js/15q-custom.js` | 0 | 1 | 0 | 0 | 0 |
| `js/15u-ui3.js` | 0 | 5 | 0 | 6 | 1 |
| `js/15v-career4.js` | 0 | 3 | 0 | 0 | 1 |
| `js/15w-modes3.js` | 0 | 3 | 1 | 2 | 0 |
| `js/15x-editor.js` | 0 | 0 | 0 | 2 | 0 |
| `js/15ze-editor2.js` | 0 | 2 | 0 | 0 | 0 |
| `js/15zfa-podium.js` | 0 | 0 | 1 | 1 | 0 |
| `js/15zg-phone.js` | 0 | 4 | 0 | 0 | 0 |
| `js/15zk-finitions.js` | 0 | 1 | 0 | 0 | 0 |
| `js/15zq-histoire.js` | 0 | 6 | 2 | 0 | 1 |
| `js/15zs-ingenieur.js` | 0 | 2 | 0 | 0 | 0 |
| `js/15zx-terre.js` | 0 | 1 | 0 | 0 | 0 |
| `js/15zz-endurance.js` | 0 | 4 | 0 | 0 | 0 |
| `js/15zzb-classement.js` | 0 | 1 | 0 | 0 | 0 |
| `js/15zzc-mfd.js` | 0 | 2 | 0 | 0 | 0 |
| `js/15zze-weekend.js` | 0 | 4 | 0 | 1 | 0 |
| `js/15zzg-nav.js` | 0 | 0 | 0 | 1 | 0 |
| `js/15zzh-tele.js` | 0 | 3 | 1 | 5 | 0 |
| `js/15zzha-grille.js` | 0 | 0 | 0 | 1 | 0 |
| `js/15zzi-temps-forts.js` | 0 | 1 | 1 | 0 | 0 |
| `js/15zzj-garage.js` | 0 | 0 | 0 | 1 | 0 |
| `js/15zzl-flashback.js` | 0 | 2 | 0 | 1 | 0 |
| `js/15zzm-schema.js` | 0 | 1 | 0 | 0 | 0 |
| `js/15zzo-zones.js` | 0 | 1 | 0 | 3 | 1 |
| `js/15zzr-souris.js` | 0 | 1 | 0 | 0 | 0 |
| `js/15zzs-enligne.js` | 0 | 0 | 0 | 2 | 0 |
| `js/15zzt-classements.js` | 0 | 2 | 0 | 0 | 0 |
| `js/15zzv-salon.js` | 0 | 2 | 0 | 0 | 0 |
| `js/15zzw-comptes.js` | 0 | 3 | 1 | 0 | 0 |
| `js/15zzy-qualifs.js` | 0 | 3 | 1 | 0 | 2 |
| `js/15zzz-arbitre.js` | 0 | 2 | 0 | 0 | 0 |
| `js/15zzzc-intersaison.js` | 0 | 6 | 1 | 2 | 2 |
| `js/15zzzd-ecurie.js` | 0 | 2 | 0 | 1 | 0 |
| `js/15zzze-coach.js` | 0 | 2 | 0 | 0 | 0 |
| `js/15zzze-trophees.js` | 0 | 1 | 0 | 2 | 1 |
| `js/15zzzf-journal.js` | 0 | 1 | 2 | 1 | 0 |
| `js/15zzzg-defi.js` | 0 | 1 | 0 | 0 | 0 |
| `js/15zzzh-modes4.js` | 0 | 1 | 1 | 0 | 0 |
| `js/15zzzi-kartfun.js` | 0 | 1 | 0 | 1 | 0 |
| `js/15zzzj-direction.js` | 0 | 0 | 0 | 3 | 0 |
| `js/15zzzk-soiree.js` | 0 | 1 | 0 | 0 | 0 |
| `js/15zzzl-comptoir.js` | 0 | 0 | 1 | 0 | 0 |
| `js/15zzzl-pause.js` | 0 | 2 | 1 | 0 | 0 |
| `js/15zzzm-jours.js` | 0 | 1 | 0 | 0 | 0 |
| `js/15zzzn-avant.js` | 0 | 0 | 1 | 0 | 0 |
| `js/15zzzn-epreuves.js` | 0 | 2 | 0 | 0 | 0 |
| `js/15zzzn-vues.js` | 0 | 0 | 0 | 1 | 0 |
| `js/15zzzo-creation.js` | 0 | 0 | 0 | 2 | 0 |
| `js/15zzzo-replays.js` | 0 | 0 | 1 | 1 | 0 |
| `js/15zzzs-fun2.js` | 0 | 1 | 0 | 0 | 0 |

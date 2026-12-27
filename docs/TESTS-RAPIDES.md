# Des tests plus rapides (25 décembre 2026)

La demande : « un banc qui joue le jeu en vitesse × 10 mais qui garde les mêmes trucs ».

Les bancs jouaient déjà les courses en accéléré (`L.sim`, pas fixe de 1/60 s, sans attendre l'écran). Le temps partait ailleurs.

| Où partait le temps | Ce qui change |
|---|---|
| Le jeu dessinait la 3D sans carte graphique, même quand le banc ne regarde pas l'image | mode rapide 1 : les ordres de dessin ne font rien |
| À chaque course, herbe, arbres et tribunes étaient reconstruits (les trois quarts du temps en carrière) | mode rapide 2 : en plus, pas de décor, seulement les barrières |
| La position de chaque voiture sur la piste recalculait les mêmes sinus (un tiers du temps d'une course) | calculés une fois par circuit (`js/03-track.js`) : le jeu en profite aussi |
| Au lancement, la place des stands était calculée pour les 71 circuits, juste pour dessiner leurs vignettes | seulement le tracé (`Track.sketch`) : le jeu s'ouvre plus vite |
| Chaque envoi relançait tous les bancs, sur 18 machines | sur une branche, seulement les bancs des fichiers changés, sur juste ce qu’il faut de machines (6 au plus) |
| Des machines finissaient en 10 minutes, d'autres en 32 | durées remesurées, bancs trop longs coupés, trois bancs à la fois par machine |

## Les trois modes

`OVALIA_RAPIDE=0` : jeu complet. `1` : sans dessin. `2` : sans dessin ni décor. `tout.js` choisit pour chaque banc (`r:` sur sa ligne) ;
un banc sans `r` garde le jeu complet : c'est le cas de tous ceux qui jugent une image. Un banc lancé seul, à la main, est en jeu complet.

    node tools/harness/tout.js --modifies                     les bancs de ce que tu viens de changer, en mode rapide
    OVALIA_RAPIDE=0 node tools/harness/tout.js --bancs=penal   le même banc, en jeu complet
    OVALIA_RAPIDE=2 node tools/harness/weekend.js --cats=gp    un banc seul, en mode rapide

### Ne dessiner que les images jugées (27 décembre 2026)

Un passage sur `main` prenait 95 minutes. Les bancs les plus lents jugent bien des images, mais la boucle du jeu redessinait toute la scène entre deux
mesures. Maintenant, en mode rapide, `L.image(page)` (ou `window.__image = true` dans la page) rallume le vrai dessin, juste pour l'image voulue.

| Banc | Avant | Après (même machine, mêmes voitures) | Ce qui change |
|---|---|---|---|
| numeros | 57 s | 14 s | sans décor, on ne dessine que les mesures ; images identiques au bit près |
| silhouettes | 46 s | 10 s | pareil ; résultats identiques |
| superpositions | 324 s | 97 s | il ne mesure que la page, jamais la 3D |
| tribunes | 98 s (3 circuits) | 110 s (79 circuits) | pas de dessin, décor construit une fois, sans les voitures ; mêmes tribunes |
| disciplines | 73 s | 35 s | une page pour toutes les catégories, pas de dessin pendant la capture |

Vérifié en cassant le jeu exprès (un numéro caché, une erreur dans le jeu) : les bancs le voient toujours.

Pièges : ce qui n'est préparé qu'une fois (reflets du ciel, schéma des dégâts) doit l'être dessin allumé, donc l'allumer avant `startRace` si l'image
compte. Après `G.render()`, éteindre avant `page.screenshot` : l'image reste, et la boucle ne redessine pas derrière.

## Est-ce le même jeu ?

Oui pour la course : `rapide.js` fait courir chaque discipline en jeu complet et en mode rapide, et compare la position, la vitesse et les
dégâts de toutes les voitures au bit près. Il vérifie aussi que le mode rapide est vraiment actif. Il tourne avec les autres bancs.

Ce que le mode rapide ne voit pas : une erreur dans la construction du décor ou dans le dessin. Les bancs d'image (jeu complet) la voient,
et **chaque lundi tout tourne en jeu complet**, bancs longs compris (à la demande : Actions › Bancs › Run workflow › « complet »).

## Sur GitHub

- Branche de travail : les bancs des fichiers changés (`--modifies`, comparé au point de départ de la branche ; `--plan` compte les machines).
  `lib.js`, `serve.js`, `faux-serveur.js`, `vendor/` ou `bancs.yml` changés : tout est relancé.
- Après une fusion, sur `main` : tous les bancs, sur 6 machines au plus, pour ne pas bloquer les branches.
- Dès qu'une demande est fusionnée ou fermée, les bancs de sa branche s'arrêtent : `main` refait tout.

### Mise en ligne « Failed » en série (25 décembre 2026)

Le site n'était pas cassé. GitHub prête 20 machines ; les bancs de cinq branches déjà fusionnées les occupaient. La mise en ligne attendait
une machine, et chaque fusion suivante annulait celle qui attendait. D'où l'arrêt des bancs à la fusion, et 6 machines au plus par branche
(6 pour `main`). Si cela revient : ne plus rien fusionner jusqu'à ce que « pages build and deployment » soit vert.

## Pour un nouveau banc

1. Une seule ligne dans `tout.js` (liste `G`) : nom, commande, temps limite `t`, durée `d` (temps mesuré ici × 2), mode `r` ; et ses fichiers dans `TABLE`.
2. Il ne juge aucune image : `r: 2`. Il a besoin du décor (caméras, objets posés) mais pas de l'image : `r: 1`. Il juge une ou deux images : `r: 1` et
   `L.image(page)` juste pour elles. Sinon, rien (jeu complet, lent).
3. Entre deux `page.evaluate`, la boucle normale du jeu avance, plus ou moins selon la machine : pour comparer deux courses au bit près,
   tout faire dans un seul appel.

## Pièges

- La page interdit les scripts écrits dans le HTML : une retouche pour un banc passe par le fichier servi (`serve.js`).
- Les barrières (`Barriers.build`) sont créées par le décor mais comptent dans la course : le mode sans décor les garde.
- Dans `sw.js`, une réponse téléchargée doit être lue tout de suite en entier : sinon les connexions se bloquent et le jeu n'est jamais gardé.

- Page « bloquée au chargement, en attente : 17-pwa.js » (26 décembre 2026) : `16-main.js` lançait la boucle du jeu avant la fin de la page, et le
  dernier script attendait derrière les images à dessiner. `16-main.js` est maintenant le dernier script (vérifié par `statique.js`) et la boucle
  part à `DOMContentLoaded`.

## Plus de numéro de version dans sw.js

Ce numéro changeait dans chaque branche : chaque fusion mettait toutes les autres pull requests en conflit, et elles repassaient leurs tests.
Maintenant le jeu redemande ses fichiers à l'ouverture (il le faisait déjà), les compare à sa copie, et prend la nouvelle version d'un seul
coup. Vérifié par `mise-a-jour.js`, y compris pour un joueur qui a encore l'ancienne version. `node tools/sw-version.js` ne change plus rien.

## Outils trouvés sur GitHub

| Outil | Ce qu'il fait | Décision |
|---|---|---|
| [timeweb](https://github.com/tungs/timeweb) | remplace l'horloge de la page et l'avance à la demande | pas pris : les bancs avancent déjà le jeu directement (`L.sim`) |
| [Playwright Clock](https://playwright.dev/docs/clock) | la même chose, déjà dans l'outil que nous utilisons | à prendre si un banc attend surtout l'horloge |
| [playwright-tia](https://github.com/MathiasPaulenko/playwright-tia) | ne lance que les tests qui utilisent un fichier changé | pas pris : il compte par fichier, et le jeu charge tous ses fichiers à chaque fois ; tout serait relancé |
| [gamecheck](https://github.com/xallindrome-labs/gamecheck) | avance l'horloge d'un jeu image par image | page impossible à lire ce jour-là : jugé sur son résumé seulement, même idée que `L.sim` |

## Reste à faire sur les tests (pause du 27 décembre 2026)

- Bancs encore lents en jeu complet, à passer à `r: 1` avec `L.image` : contexte (1083 s sur GitHub), effets (872), public (694), garage (438), modeles (425),
  sechage (399). Et sans dessin mais longs : pilote-3 (882), ui-en-2 (905), weekend-4 (824), tele et temps-forts (470).
- Remettre à jour les `d:` de `tout.js` après un passage complet sur `main`.
- `superpositions` (petit · gp · tele) a signalé une fois sur trois « btnPit × drsTag » : défaut rare de l'écran ou du banc, cause non trouvée.
- Une branche d'avant la PR 154 qui touche `tout.js` : prendre le fichier de `main`, y remettre ses lignes (`d` et `r` sur la ligne du banc). Ne pas
  fusionner ce fichier avec `merge=union` : essayé, l'ancienne forme revient sans conflit et le fichier est cassé.

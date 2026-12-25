# Règles propres à chaque sport

Réponse aux problèmes 3, 4, 10, 11 et 14 de [CONCEPTION.md](CONCEPTION.md). Les règles avaient été écrites pour le stock-car, puis pour le
Grand Prix, et servaient partout. Maintenant, chaque discipline a une fiche dans `js/05z-sports.js` et le reste du jeu la lit.

## Ce qui change, sport par sport

| Sport | Commissaires | Drapeaux | Arrêts | Qualifications | Réglages retirés |
|---|---|---|---|---|---|
| Grand Prix, hypercars, prototypes, GT, américaine | référence | jaune, bleu puni | stratégie | chrono | aucun |
| Formules, tourisme, électrique | référence (tourisme : un peu plus souples) | jaune, bleu puni | réparer seulement | chrono | aucun |
| Poids lourds | un peu plus souples | jaune, bleu puni | réparer seulement | chrono | aileron |
| Stock-car, camions | contacts admis (seuil × 1,4) | jaune, bleu montré | stratégie | chrono | aucun |
| Anciennes | contacts admis (× 1,4) | jaune, bleu montré | stratégie | chrono | aileron, freins |
| Late, super-modifieds, modifieds, sprint cars | contacts admis (× 1,4) | jaune, bleu montré | réparer seulement | chrono | aucun |
| Legends, midgets | contacts admis (× 1,4) | jaune, bleu montré | réparer seulement | chrono | aileron (et freins en legends) |
| Rallycross | contacts admis (× 1,5) | jaune, bleu montré | aucun | chrono | aileron |
| Kart | sévères (× 0,45) | jaune, bleu puni | aucun | chrono | aileron, freins |
| Tondeuses | sévères (× 0,5) | jaune, bleu montré | aucun | chrono | tout sauf pression et boîte |
| Camions monstres | aucun, on se rentre dedans | aucun | aucun | non | tout sauf pression, raideur et boîte |
| Drift | aucun (points de glisse) | aucun | aucun | non | aileron |
| Derby | aucun, pas de sens de marche | aucun | aucun | non | tout sauf pression et boîte |

Le seuil est la force du choc à partir de laquelle les commissaires regardent. Un kart fait moins de 100 kg et n'a pas de carrosserie : un
petit choc suffit à sortir quelqu'un. Un stock-car se frotte à chaque tour.

## Contresens

Partout sauf au derby, pour le joueur seulement (`Rules.wrongWay`) :

1. au bout d'une seconde, un panneau CONTRESENS (3 s en marche arrière : on a le droit de reculer pour se dégager) ;
2. au bout de 6 s ou de 60 m, 10 s de pénalité ;
3. au bout de 10 s, la voiture est remise dans le bon sens (hors ligne) ;
4. la troisième fois, drapeau noir : disqualifié (hors ligne, avec les pénalités).

Un choc avec quelqu'un qui roule à l'envers est toujours sa faute. Un tête-à-queue ne déclenche rien. En règles « Simple », le panneau et le
replacement restent, sans pénalité.

Accrochages répétés : au cinquième dont on est responsable, dernier avertissement ; au sixième, drapeau noir.

## Écran de course et menus

- Page Stratégie et page Moteur cachées dans les sports sans arrêt ; mélange, mode moteur et répartition des freins seulement s'ils existent.
- Atelier : seulement les réglages de la voiture. L'effet estimé est calculé à la vitesse de cette voiture. L'ingénieur ne conseille plus
  un réglage absent.
- Un même réglage n'a plus le même poids partout (`SPORT_FX`) : l'aileron d'une voiture de tourisme vaut moins de la moitié de celui d'une
  monoplace, la raideur compte plus en kart (le châssis est sa suspension), l'équilibre plus en drift. Grand Prix : inchangé.
- Course rapide : pas d'arrêt obligatoire, de place de départ ni de nombre de tours là où cela n'a pas de sens ; les règles listées sont
  celles du sport choisi.
- Contrats de sponsors : pas de « sans arrêt » en kart, pas de « meilleur tour » en derby, et des places à la taille du plateau.
- Derby et drift : ni temps au tour, ni contre-la-montre, ni menace de faux départ (il n'était pas puni). Derby : ni « changement en tête »
  ni « places gagnées » ; le bilan montre les dégâts.
- Gomme unique : son nom suit le sport et le sol (pneus gazon, terre, géants, mixtes, de route, d'époque, de camion).
- Drapeau bleu : le compteur attend quand la voiture est arrêtée ou coincée.

## Ajouter un sport

Une ligne dans `SPORTS`. Ce qui n'est pas écrit vient de `SPORT_BASE`. Banc : `node tools/harness/regles.js`.

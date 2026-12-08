# Lot 3 · Moteur de rendu v2 (« Rendu 2027 »)

Ce que tu as demandé : « un BIEN meilleur qualité graphique pour TOUT (circuit, voiture…) », sans rien avoir à faire.
Ce lot change **la lumière, le ciel et l'image** de tout le jeu d'un coup (les 51 circuits, les 21 catégories, tous les
décors), sans fichier à télécharger. Les matières (asphalte, béton, herbe, textures) sont le lot 4.

## Ce qui a changé pour le joueur
- **Un vrai ciel**, calculé pixel par pixel, à tous les niveaux graphiques :
  - dégradé du zénith à l'horizon, qui rejoint exactement la brume du lointain (avant : une couture entre les deux) ;
  - **nuages** en couche continue qui dérivent avec le vent, plus ou moins couverts selon l'ambiance (ciel couvert :
    tout est gris ; plein soleil : quelques nuages) et la pluie, éclairés du côté du soleil
    (avant : 16 taches blanches plates qui tournaient au-dessus du circuit) ;
  - **le soleil** avec son halo et, quand il est bas, la lueur orangée de l'horizon ;
  - **la nuit** : étoiles qui scintillent et lune.
- **Le soleil est à la bonne hauteur pour l'heure** : 48° le jour, 66° en plein soleil, 17° en fin d'après-midi,
  6° au crépuscule, 8° à l'aube (de l'autre côté : à l'est), et la lumière de la nuit vient de la lune. Les ombres
  s'allongent au crépuscule, les voitures sont éclairées de côté. Quand le ciel évolue pendant une longue course
  (fin d'après-midi → crépuscule → nuit), le soleil descend avec lui.
  Avant : le soleil était toujours au même endroit, à 52°, même « au crépuscule » sous un ciel orangé.
- **Courbe de tons** (neutre) : les blancs en plein soleil ne sont plus « brûlés » ; les couleurs moyennes ne bougent
  pas. La nuit, l'image est un peu plus exposée.
- **Haut et plus** :
  - les **reflets** des carrosseries, des vitres et des flaques montrent **le vrai ciel de la manche** (son soleil,
    ses nuages, sa couleur) ; avant, c'était toujours le même ciel bleu, même la nuit ;
  - un **vernis** sur la peinture : une couche brillante par-dessus une base plus douce, comme une vraie carrosserie ;
  - **ombres adoucies** et plus légères par temps couvert, sous la pluie et la nuit (avant : aussi noires sous un ciel gris).
- **Hyper et plus** (là où le jeu a déjà sa passe d'image) :
  - **ombrage d'ambiance** : le dessous des voitures, le pied des murs et les recoins s'assombrissent ; les voitures
    sont posées sur la piste au lieu de flotter ;
  - **halo des lumières** autour du soleil, des reflets forts et des phares (nouveau réglage « Halo des lumières ») ;
  - **étalonnage propre à chaque heure** : plus chaud en fin d'après-midi et au crépuscule, plus froid et plus doux
    par temps couvert, bleuté la nuit (avant : le même pour toutes).
- **Nouveau réglage « Rendu 2027 »** (Réglages → Affichage, juste sous la qualité graphique), actif par défaut :
  « Non » remet exactement l'ancien rendu, en direct, pour comparer.
- **Ultra bas** tient enfin son budget de 70 000 triangles partout, à l'image identique ou presque (voir plus bas).

## Images avant / après
Captures faites avec `tools/harness/shots.js` (même circuit, même seconde de course, même angle), ancien rendu
(`--opt=r2:0`) puis nouveau : 4 circuits (ovale court, circuit routier, kartodrome, col de montagne) × 3 niveaux
(Bas, Haut, Hyper) en plein jour, puis crépuscule, nuit et fin d'après-midi en Hyper sur le routier et le col.
Les images ne sont pas dans le dépôt (plusieurs dizaines de Mo) ; elles se refont en 15 min avec :
`node tools/harness/shots.js --out=captures --levels=2,4,5 --opt=r2:0 --tag=avant` puis `--opt=r2:1 --tag=apres`
(et `--sky=dusk`, `--sky=night`, `--sky=golden`).

Ce qu'on y voit, à mon avis :
- **Jour** : vrais nuages au lieu de taches ; voitures posées au sol (Hyper) ; peinture plus brillante ; blancs moins
  durs. Le changement est net en Hyper, plus discret en Bas (ciel et nuages surtout).
- **Crépuscule** : le plus grand écart. Le soleil rasant dore les montagnes et prend les voitures de côté ; la piste
  fonce ; avant, c'était un éclairage de midi sous un ciel orangé.
- **Nuit** : ciel étoilé, image un peu plus sombre et plus contrastée ; les phares et les projecteurs ressortent mieux.
- **Fin d'après-midi** : nuages dorés, lumière chaude et basse.

## Grille de qualité (12 critères, notés de 0 à 3 sur les captures, par moi)
| # | Critère | Haut avant | Haut après | Hyper avant | Hyper après |
|---|---|---|---|---|---|
| 1 | Lumière | 1 | 2 | 1 | 2,5 |
| 2 | Matière | 1 | 1,5 | 1,5 | 2 |
| 3 | Répétition | 1 | 1 | 1 | 1 |
| 4 | Profondeur | 1 | 1,5 | 1,5 | 2,5 |
| 5 | Horizon | 1,5 | 2 | 1,5 | 2 |
| 6 | Proportions | 1,5 | 1,5 | 1,5 | 1,5 |
| 7 | Détail proche | 1 | 1 | 1,5 | 1,5 |
| 8 | Mouvement | 1,5 | 1,5 | 2 | 2 |
| 9 | Météo | 1,5 | 1,5 | 2 | 2 |
| 10 | Nuit | 1,5 | 2 | 1,5 | 2 |
| 11 | Étalonnage | 1 | 2 | 1,5 | 2,5 |
| 12 | Propreté | 2 | 2 | 2 | 2 |
| | **Moyenne** | **1,25** | **1,63** | **1,54** | **1,96** |

Cibles du plan : Haut 1,8, Hyper 2,2, Hyper Max 2,5. **Pas encore atteintes** : la répétition (3), le détail proche (7)
et les proportions (6) dépendent des matières (lot 4) et des voitures (lots 5 et suivants), pas du moteur de rendu.

## Coût
| Mesure (4 circuits, mêmes images) | Bas | Haut | Hyper |
|---|---|---|---|
| Triangles | identiques | identiques | identiques (± 0,1 %) |
| Appels de dessin | −2 | −2 | +3 (halo : 5 petites passes au quart de la taille) |
| Textures en mémoire | −1 (les nuages en image disparaissent) | +1 (reflets du ciel) | +3 |

Ce qui coûte en calcul : le ciel (un bruit à 3, 4 ou 5 étages selon le niveau, sur la partie de l'écran où on voit le ciel),
l'ombrage d'ambiance d'Hyper (16 paires de lectures de profondeur par pixel, limité aux 120 premiers mètres), le vernis
(Haut et plus) et les reflets du ciel, recalculés au départ et au plus toutes les 4 s quand le ciel change.
En rendu logiciel, une image d'Hyper Max prend autant de temps avec et sans le Rendu 2027 (≈ 40 s dans les deux cas :
c'est Hyper Max lui-même qui coûte, pas ce lot). **Les vraies images par seconde ne peuvent se mesurer que sur un
vrai appareil** : si ça rame, le réglage « Rendu 2027 » se coupe.

## Ultra bas : budget de 70 000 triangles
| Circuit (Ultra bas, 30 voitures) | Avant | Après |
|---|---|---|
| Kart Arena (kart1) | 128 948 | **57 182** |
| Kartodrome des Tilleuls (kart2) | — | **67 036** |
| Circuit international de Valmont (kart6) | — | **56 564** |
| Col des Aiguilles (GT) | 74 869 | **61 553** |
| **Les 51 circuits** (une course chacun) | 8 au-dessus | **69 507 au plus** (super-ovale), 51 788 en moyenne |

D'où venait l'excès :
- **les piles de pneus des kartings** : chaque pile, c'étaient 2 pneus fermés (dessus, dessous, et le contact entre les
  deux, qui ne se voient jamais), 56 triangles × 2 300 piles. Maintenant un seul cylindre ouvert + le dessus :
  21 triangles, **image identique** à tous les niveaux. En Ultra bas, la bordure devient un muret continu de même hauteur
  avec la bande rouge et blanche (comme les murs de pneus des grands circuits) : 6 triangles tous les 2 m ;
- **le terrain en relief** (col, désert, forêt…) : mailles de 22 m au lieu de 16 en Ultra bas.

## Où c'est dans le code
- `js/15zm-rendu2.js` (nouveau, avant `16-main.js`) : `R2` (ciel calculé, soleil selon l'heure, couleurs des nuages,
  lumière du soleil ou de la lune, courbe de tons, ombres selon la couverture, reflets du ciel par `PMREMGenerator`),
  `SKY_SUNPOS` (hauteur, direction, nuit, nuages de chaque ambiance), surcouches de `applyScene` et `render`.
  Corrige au passage la teinte du ciel dans `applyScene` (la ligne qui la posait était restée dans un commentaire).
- `js/04d-look.js` : `Look.setSun` (direction du soleil, carte d'ombres qui suit toujours le joueur au texel près),
  `Look.setEnv` (carte de reflets remplaçable), peinture en `MeshPhysicalMaterial` avec vernis quand le Rendu 2027 est actif.
- `js/15l-ambiance.js` : le ciel qui évolue fait aussi descendre le soleil ; passe d'image d'Hyper : ombrage d'ambiance
  (profondeur seule, sans normales : écart à la moyenne de deux points opposés en 1/z, nul sur un plan), halo des
  lumières, courbe de tons appliquée avant l'étalonnage, étalonnage par heure.
- `js/04g-barriers.js` (piles de pneus), `js/05h-tracks3.js` (terrain en Ultra bas).
- Réglages : `r2` et `fxBloom` dans `js/12-save.js` (bornes et valeurs par défaut), `js/14-sound.js` (libellés),
  `js/15h-menus.js` (groupe Affichage), anglais dans `js/00c-lang-en-2027.js`.
- Outil : `tools/harness/shots.js` prend `--opt=` (options de la sauvegarde), `--sky=` (ambiance imposée) et `--tag=`.

## Vérifié
- **Bascule en direct** (`r2:1 → 0 → 1` en pleine course, puis les 6 niveaux de qualité, puis une longue course où le
  ciel passe de la fin d'après-midi à la nuit) : 0 erreur ; « Non » rétablit exactement l'ancien ciel, l'ancienne
  courbe de tons, l'ancien soleil et l'ancienne carte de reflets ; le soleil descend bien de 17° à −16° (lune).
- **40 courses** (`tools/harness/races.js`, 20 catégories × 2 circuits) : 0 erreur, 0 course non finie. 39 sur 40
  donnent exactement le même résultat qu'au lot 2 (le rendu ne touche pas à la course) ; la 40e (ovale en huit) a un
  meilleur tour qui diffère de 0,08 s : c'est l'écart résiduel entre deux sessions déjà noté au lot 2, pas ce lot.
- **Interface** (`tools/harness/ui.js`) : 193 clics, 0 chemin en erreur, 0 bouton sans nom (les deux nouveaux
  réglages compris, en français et en anglais).
- **Ultra bas sur les 51 circuits** : 0 erreur, aucun au-dessus de 70 000 triangles (tableau plus haut).
- **Captures** avant / après : 4 circuits × 3 niveaux + 3 ambiances, 0 erreur dans la console.

## Ce que je n'ai pas fait, et pourquoi
- **Ombres en cascade** (3 ou 4 zones) : une seule carte d'ombres suit toujours le joueur (70 m en Haut, 115 m en Hyper).
  Les cascades demandent de réécrire la gestion des ombres de Three.js pour ce jeu ; à faire avec le lot 4, quand le
  décor aura des matières qui en profitent (sinon le gain se voit peu sur des surfaces unies).
- **Occlusion précalculée et sondes de lumière** : il faut l'« atelier » (calcul hors du jeu, lot 4) ; l'ombrage
  d'ambiance d'Hyper en fait une partie à l'écran.
- **Halo des lumières en Haut** (le plan le prévoyait dès Haut) : Haut n'a pas de passe d'image, et en ajouter une
  coûte sur les machines moyennes. Il est en Hyper et Hyper Max.
- **Éclairs, brume de chaleur, rayons de lumière, flou radial des roues, auto-exposition, particules refondues** :
  pas dans ce lot ; météo et particules vont avec le lot 4 (carte d'état de la piste), le reste avec l'interface et
  les caméras (lot 13).
- **Notes cibles de la grille non atteintes** (voir plus haut) : ce lot améliore la lumière et l'image, pas les
  matières ni les modèles. Hyper Max n'a pas été noté : en rendu logiciel, une image prend 40 s.
- **Images par seconde réelles** : le plan demandait que tu joues 5 minutes sur PC et téléphone ; tu ne veux rien avoir
  à faire, donc ce n'est pas mesuré. Le réglage « Rendu 2027 » permet de revenir à l'ancien rendu en un clic.
- **Appels de dessin en Ultra bas** : le plan visait 120 au plus ; 18 circuits sur 51 dépassent (155 au plus sur le
  super-ovale, 122 à 141 ailleurs). Mesuré sur le super-ovale : 89 appels pour les 30 voitures
  (3 chacune : carrosserie, décoration, feux), 50 pour le décor, 16 pour le reste. Ce n'est pas le rendu : le gain est
  dans les voitures (les dessiner d'un seul appel pour toutes), je le reprends avec elles (lot 5 et suivants).
- **Le réglage « Rendu 2027 »** devait être retiré au lot 16 : je le garderai s'il sert aux machines faibles.

# R0 · Cartographie des surcouches à absorber

Relevé par ast-grep (`G.$M = function($$$A){$$$B}`) des surcouches des méthodes de `Game` que la refonte va réécrire. Pour chacune : le fichier et la ligne, le commentaire le plus proche (ce qu’elle fait, d’après son auteur ; « — » quand il n’y en a pas), et le lot qui doit l’**absorber** : réécrire son effet dans le nouveau code, puis la supprimer.

Les lignes suivent l’ordre de chargement de `index.html` : chaque surcouche appelle la précédente, donc **la dernière de la liste s’exécute en premier** (elle enveloppe toutes les autres).

Règle d’attribution (corrigée en R1) : `drawTower` → R1 ; `updateHud` selon ce qu’affiche la surcouche ; `drawResults`/`resultsBack` → R9 ; `render` → R12 ; sinon le lot du thème du fichier (règles → R4, carrière → R5, histoire → R6, menus et modes → R7, décor et rendu → R12…).

## `startRace` · 27 surcouches

| Fichier:ligne | Ce qu’elle fait (commentaire) | Lot |
|---|---|---|
| `js/15i-quick.js:268` | — | **absorbée en R7** (`Game.startRace`) |
| `js/15k-careerlife.js:198` | épreuves annexes et coupe : avec la discipline de la catégorie de la carrière | **absorbée en R5** (`Game.startRace`) |
| `js/15l-ambiance.js:339` | ---------- branchements ---------- | **absorbée en R14** (`Game.ambStart`, appelé à la fin de `Game.startRace`) |
| `js/15n-race.js:93` | ---------- branchements ---------- | **absorbée en R8** (`Game.raceStartSetup`, appelé par `Game.startRace`) |
| `js/15o-rules2.js:169` | — | **absorbée en R8** (`Game.rulesStart`, appelé par `Game.startRace`) |
| `js/15p-cats2.js:74` | — | **absorbée en R14** (`Game.catsStart`, appelé à la fin de `Game.startRace`) |
| `js/15q-custom.js:310` | livrée enregistrée pour la catégorie : appliquée au départ de chaque course de cette catégorie | **absorbée en R4** (`Game.catLivery`, appelé par `Game.startRace`) |
| `js/15r-tracks3.js:24` | — | **absorbée en R14** (`Game.tunReset`, appelé au début de `Game.startRace`) |
| `js/15s-pitlife.js:297` | — | **absorbée en R14** (`Game.pitlifeStart`, appelé à la fin de `Game.startRace`) |
| `js/15u-ui3.js:360` | — | **absorbée en R7** (`Game.startRace`) |
| `js/15x-editor.js:507` | la course rapide choisit son circuit par un rang dans TRACK_ORDER : un circuit dessiné n'y figure pas, on le p | **absorbée en R7** (`Game.startRace`, au début) |
| `js/15z-incidents.js:332` | nouvelle course : cônes relevés | **absorbée en R4** (`Cones.restore`, appelé par `Game.startRace`) |
| `js/15za-joueur.js:84` | barre d'aide | **absorbée en R7** (`Game.showHelp`, appelé par `Game.startRace`) |
| `js/15zd-modes.js:136` | ================= branchements communs ================= | **absorbée en R7** (`Game.modesStart`, appelé par `Game.startRace`) |
| `js/15zd-modes.js:170` | l'ancien calcul (points tirés au hasard) est sauté | **absorbée en R7** (`Game.startRace`, au début) |
| `js/15zf-extras.js:190` | nouvelle course : traces effacées, podium refermé | **absorbée en R9** (`Game.extrasStart`, appelé par `Game.startRace`) |
| `js/15zg-phone.js:129` | — | **absorbée en R7** (`Game.phoneStart`, appelé par `Game.startRace`) |
| `js/15zj-strategie.js:180` | départ : échelle de la course, compteurs d'arrêts, carburant de départ sans ravitaillement | **absorbée en R14** (`Game.stratStart`, appelé à la fin de `Game.startRace`) |
| `js/15zk-finitions.js:67` | — | **absorbée en R8** (`Game.loaderStart` et `Game.finStart`, appelés au début et à la fin de `Game.startRace`) |
| `js/15zl-accueil.js:80` | — | **retirée en R6** (le hub Histoire n'existe plus) |
| `js/15zn-matieres.js:178` | — | **absorbée en R14** (`Game.trackStateStart`, appelé à la fin de `Game.startRace`) |
| `js/15zq-histoire.js:680` | ----- saisons d'histoire dans les carrières ----- | **absorbée en R6** (`Game.recitRace`, appelé par `Game.beginRace` et `Game.wkSimRace`) |
| `js/15zr-physique2.js:55` | — | **absorbée en R14** (`Game.carReset` au début de `Game.startRace`, `Game.physStart` à la fin) |
| `js/15zs-ingenieur.js:76` | une clé par course : le relevé repart à zéro | **absorbée en R3** (`Eng.raceStart`, appelé par `Game.startRace`) |
| `js/15zx-terre.js:145` | — | **absorbée en R14** (`Game.dirtStart`, appelé à la fin de `Game.startRace`, en dernier) |
| `js/15zy-embranchement.js:133` | — | **retirée en R6** (tendance de l'acte 1 : la voie suit la catégorie où l'on monte) |
| `js/15zz-endurance.js:122` | ---------- branchements ---------- | **absorbée en R8** (`Game.enduStart`, appelé par `Game.startRace`) |

## `update` · 18 surcouches

| Fichier:ligne | Ce qu’elle fait (commentaire) | Lot |
|---|---|---|
| `js/15i-quick.js:267` | ---------- branchements ---------- | **absorbée en R7** (`Game.tickSystems`, appelé par `Game.update`) |
| `js/15l-ambiance.js:340` | — | **absorbée en R14** (`Game.ambStep`, appelé à la fin de `Game.step`) |
| `js/15n-race.js:109` | — | **absorbée en R8** (`Game.racePre` et `Game.racePost`, appelés par `Game.step`) |
| `js/15o-rules2.js:139` | accidentées, sur la piste (pas les voitures arrêtées à leur stand ni celles qui freinent derrière) | **absorbée en R8** (`Game.rulesPost`, appelé par `Game.step`) |
| `js/15p-cats2.js:86` | — | **absorbée en R14** (`Game.catsStep`, appelé à la fin de `Game.step`) |
| `js/15s-pitlife.js:284` | — | **absorbée en R14** (`Game.pitlifeStep`, appelé à la fin de `Game.step`) |
| `js/15u-ui3.js:363` | vibrations : vibreurs et bas-côtés, rapports et rupteur, drapeaux ; disposition recalée de temps en temps (les | **absorbée en R7** (`Game.rumbleTick`, appelé par `Game.tickSystems`) |
| `js/15v-career4.js:201` | — | **retirée en R6** (plus de mode manager) |
| `js/15z-incidents.js:331` | cônes renversés (04g-barriers.js) | **absorbée en R8** (`Game.incStep`, appelé par `Game.step`) |
| `js/15za-joueur.js:85` | — | **absorbée en R7** (`Game.helpTick`, appelé par `Game.tickSystems`) |
| `js/15za-joueur.js:97` | — | **absorbée en R7** (`Game.stuckTick`, appelé par `Game.tickSystems`) |
| `js/15zc-decor.js:135` | — | **absorbée en R14** (`Game.decorStep`, appelé à la fin de `Game.step`) |
| `js/15zd-modes.js:143` | — | **absorbée en R7** (`Game.driftTick`, appelé par `Game.tickSystems`) |
| `js/15zj-strategie.js:274` | arrêt obligatoire (course rapide) : vérifié en entrant dans le dernier tour, comme la règle des deux gommes | **absorbée en R14** (`Game.stratStep`, appelé à la fin de `Game.step`) |
| `js/15zk-finitions.js:248` | ---------- chaque image ---------- | **absorbée en R8** (`Game.loadFrame` et `Game.finAfter`, appelés par `Game.frameStep`) |
| `js/15zn-matieres.js:180` | — | **absorbée en R14** (`Game.trackStateStep`, appelé à la fin de `Game.step`) |
| `js/15zs-ingenieur.js:73` | relevé seulement | **absorbée en R3** (`Eng.step`, appelé par `Game.update`) |
| `js/15zz-endurance.js:134` | — | **absorbée en R8** (`Game.enduUpdate`, appelé par `Game.update` (relais du coéquipier : plusieurs `Game.frameStep` par image)) |

## `updateHud` · 7 surcouches

| Fichier:ligne | Ce qu’elle fait (commentaire) | Lot |
|---|---|---|
| `js/15n-race.js:130` | départ arrêté : 5 feux rouges | **absorbée en R8** (`Game.lightsHud`, appelé par `Game.updateHud`) |
| `js/15z-incidents.js:334` | bandeau du haut : jaune local près de soi, VSC | **absorbée en R8** (`Game.incHud`, appelé par `Game.updateHud`) |
| `js/15za-joueur.js:58` | bandeaux du tour de formation et des qualifications | **absorbée en R8** (`Game.formHud`, appelé par `Game.updateHud`) |
| `js/15zd-modes.js:172` | derby : l'affichage montre les survivants et le temps restant à la place des tours | **absorbée en R14** (`Game.scoreHud`, appelé à la fin de `Game.updateHud`) |
| `js/15zf-extras.js:194` | podium : trois secondes après ton arrivée, à la place du tableau (qui s'affiche ensuite) | **absorbée en R9** (`Game.podiumTick`, appelé par `Game.updateHud`) |
| `js/15zg-phone.js:122` | — | **absorbée en R7** (`Game.phoneHudTick`, appelé par `Game.updateHud`) |
| `js/15zk-finitions.js:174` | le bandeau des feux passait devant celui du faux départ : on le montre 1,6 s, puis les feux reviennent | **absorbée en R8** (`Game.jumpHud`, appelé par `Game.updateHud`) |

## `drawTower` · 1 surcouche

| Fichier:ligne | Ce qu’elle fait (commentaire) | Lot |
|---|---|---|
| `js/15za-joueur.js:73` | classement des qualifications | **absorbée en R1** (`js/15zzb-classement.js`) |

## `drawResults` · 11 surcouches

| Fichier:ligne | Ce qu’elle fait (commentaire) | Lot |
|---|---|---|
| `js/15i-quick.js:273` | — | **absorbée en R9** (`Game.resQuick`, appelé par `Game.drawResults`) |
| `js/15j-career3.js:157` | — | **absorbée en R9** (`Game.resPractice`) |
| `js/15k-careerlife.js:172` | — | **absorbée en R9** (`Game.resSide`) |
| `js/15v-career4.js:269` | — | **absorbée en R9** (`Game.resPar`) |
| `js/15w-modes3.js:449` | résultats : lignes en plus (championnat, semaine, histoire) | **absorbée en R9** (`Game.resModes`) |
| `js/15za-joueur.js:44` | — | **absorbée en R9** (`Game.resSync`) |
| `js/15zd-modes.js:191` | écran d'arrivée : des points (drift) ou des dégâts (derby) pour tout le monde, pas un temps pour le premier | **absorbée en R9** (`Game.resTable` classe tout le monde au score ; `Game.resScore` ne garde que le titre) |
| `js/15zq-histoire.js:617` | — | **absorbée en R9** (`Game.resHist`) |
| `js/15zx-terre.js:171` | — | **absorbée en R9** (`Game.resDirt`) |
| `js/15zy-embranchement.js:107` | écran d'arrivée d'une séance : ce que la séance mesure (pas de victoire à aller chercher) | **retirée en R6** (avec les séances du mode Histoire) |
| `js/15zz-endurance.js:185` | arrivée : place dans la classe, relais et temps de conduite | **absorbée en R9** (`Game.resEndu`) |

## `resultsBack` · 7 surcouches

| Fichier:ligne | Ce qu’elle fait (commentaire) | Lot |
|---|---|---|
| `js/15j-career3.js:163` | — | **absorbée en R9** (`Game.backPractice`, appelé par `Game.resultsBack`) |
| `js/15k-careerlife.js:177` | — | **absorbée en R9** (`Game.backSide`) |
| `js/15w-modes3.js:479` | — | **absorbée en R9** (`Game.backModes`) |
| `js/15x-editor.js:500` | après un essai : retour à l'éditeur ; un tour bouclé sur ton circuit donne un trophée | **retirée en R9** (jamais atteinte : `15ze-editor2.js` interceptait le même cas avant elle) |
| `js/15ze-editor2.js:858` | après un essai : retour au nouvel éditeur | **absorbée en R9** (`Game.backEditor`) |
| `js/15zq-histoire.js:634` | — | **absorbée en R9** (`Game.backHist`) |
| `js/15zx-terre.js:191` | — | **absorbée en R9** (`Game.backDirt`) |

## `render` · 7 surcouches

| Fichier:ligne | Ce qu’elle fait (commentaire) | Lot |
|---|---|---|
| `js/15zc-decor.js:140` | — | R12 |
| `js/15ze-editor2.js:838` | écran opaque : inutile de dessiner la scène dessous | R12 |
| `js/15zf-extras.js:203` | — | R12 |
| `js/15zk-finitions.js:75` | — | R12 |
| `js/15zl-accueil.js:77` | — | **absorbée en R7** (`Showroom.render`, appelé par `Game.render` sur l'accueil) |
| `js/15zm-rendu2.js:168` | chaque image | R12 |
| `js/15zn-matieres.js:183` | — | R12 |

## `settle` · 6 surcouches

| Fichier:ligne | Ce qu’elle fait (commentaire) | Lot |
|---|---|---|
| `js/15j-career3.js:148` | ---------- branchements ---------- | **absorbée en R5** (`Game.settle` : essais libres ; `Game.careerAfter` : catégories débloquées) |
| `js/15k-careerlife.js:190` | — | **absorbée en R5** (`Game.careerAfter` : catégories courues, objectifs) |
| `js/15o-rules2.js:182` | IA adaptative : après chaque course, le niveau des adversaires suit tes résultats | **absorbée en R8** (`Game.aiAdapt`, appelé par `Game.settle` après `Game.settleRace`) |
| `js/15v-career4.js:264` | résultat de course en mode manager : salaire du pilote | **retirée en R6** (plus de mode manager) |
| `js/15zq-histoire.js:702` | — | **absorbée en R6** (`Game.settle` appelle `Recit.afterRace`) |
| `js/15zx-terre.js:155` | fin d'une manche ou du repêchage : pas de points ni d'argent ; la suite de la soirée | **absorbée en R14** (`Game.dirtSettle`, appelé au début de `Game.settle`, qui s'arrête là quand elle rend `true`) |

## `onPlayerLap` · 6 surcouches

| Fichier:ligne | Ce qu’elle fait (commentaire) | Lot |
|---|---|---|
| `js/15i-quick.js:269` | — | **absorbée en R7** (`Game.onPlayerLap`) |
| `js/15n-race.js:192` | pas de « tour » pendant le lancement | **absorbée en R8** (au début de `Game.onPlayerLap`) |
| `js/15w-modes3.js:443` | fantôme reçu battu | **absorbée en R7** (`Game.onPlayerLap`) |
| `js/15x-editor.js:512` | — | **absorbée en R7** (`Game.onPlayerLap`) |
| `js/15zy-embranchement.js:98` | — | **retirée en R6** (séances d'essai de l'embranchement : plus de mode Histoire à part) |
| `js/15zy-embranchement.js:148` | — | **retirée en R6** (tendance de l'acte 1) |

## Bilan

90 surcouches sur 9 méthodes. Par lot : R1 1 (absorbée) · R2 4 · R3 2 (absorbées) · R4 11 · R5 5 · R6 5 · R7 17 · R8 6 · R9 20 · R12 12 · R13 1 · R14 6.

Correction faite pendant R1 : les 7 surcouches de `updateHud` ne touchent pas au classement (feux, bandeaux, podium, derby, téléphone) ; elles vont aux lots de leur thème (R7, R8, R9, R14), de même que les surcouches de `15u-ui3.js` (disposition du HUD, vibrations) et de `15zg-phone.js`. R1 a absorbé la seule surcouche de `drawTower` : la méthode n'en a plus aucune.

Bilan après R4 : R4 2 absorbées (`15q-custom.js:310`, `15z-incidents.js:332`), 9 reportées en R8 (elles règlent la course elle-même : drapeau bleu, incidents, IA adaptative, endurance). R8 passe à 15.

Bilan après R5 : R5 3 absorbées (`15j-career3.js:148`, `15k-careerlife.js:190` et `:198`) ; les 2 surcouches du mode manager (`15v-career4.js:201` et `:264`) passent en R6, car le mode manager n'existe plus en carrière de pilote et ne sert plus qu'aux carrières de l'histoire. R6 passe à 7.

Bilan après R6 : les 7 surcouches de R6 sont absorbées ou retirées (`15zq-histoire.js:680` et `:702` → `Game.recitRace` et `Game.settle` ; `15zy-embranchement.js:98`, `:133`, `:148` retirées avec la tendance et les séances du mode Histoire ; `15v-career4.js:201` et `:264` retirées avec le mode manager), plus `15zl-accueil.js:80` (prévue en R7) retirée avec le hub Histoire. Hors des 9 méthodes suivies, R6 retire aussi les surcouches `beginRace` de `15zq-histoire.js`, `drawResults` / `onPlayerLap` / `detectPasses` / `processImpacts` / `startPractice` de `15zy-embranchement.js`, `storyCards` / `storyAct` (rembobinage du gala) et toute l'ancienne navigation du hub Histoire de `15zl-accueil.js`. R7 passe à 16.


Bilan après R7 : les 16 surcouches de R7 sont absorbées. `startRace` appelle lui-même le rattrapage, la télémétrie, les vibrations, la barre d'aide, le derby et le drift, ainsi que le DRS du téléphone. Le circuit dessiné et la remise à zéro du drift sont faits au début de `startRace`. `update` appelle `Game.tickSystems` à la fin de chaque pas (et pendant un replay, comme avant). `onPlayerLap` donne le record, le fantôme battu et le succès du circuit dessiné. `updateHud` appelle le rangement des commandes tactiles. Les listes de sous-onglets du QG ne sont plus remplacées par `15k-careerlife.js` puis `15v-career4.js` : une seule liste, dans `15j-career3.js`. En avance sur R12, la surcouche de `render` de l'accueil (`15zl-accueil.js:77`) est absorbée aussi : `Game.render` appelle `Showroom.render`. Aucune nouvelle surcouche : la navigation des menus (`15zzg-nav.js`) et l'accueil (`15zl-accueil.js`, `Showroom`) n'en posent pas.

Bilan après R8 : les 15 surcouches de R8 sont absorbées. Elles comprennent les 9 reportées de R4. `Game.update` ne fait plus que le relais d'endurance (`Game.enduUpdate`) puis `Game.frameStep`. `frameStep` s'occupe de l'écran de chargement et des finitions. Il appelle `Game.step`, qui enchaîne le départ lancé, `Game.simStep` (l'ancien corps de `update`), `Game.tickSystems`, les aides de course, les règles et les incidents. Les 7 surcouches de `update` qui restent, attribuées à d'autres lots (`15l`, `15p`, `15s`, `15zc`, `15zh`, `15zj`, `15zn`), enveloppent maintenant `Game.step`. `Game.settle` appelle `Game.settleRace` puis l'IA adaptative. Les 40 courses de `races.js` sont identiques octet pour octet à R7. Le module télé (`15zzh-tele.js`) ne pose aucune surcouche : le cœur l'appelle (`Tele.tick` dans `tickSystems`, `Tele.want` dans `beginRace` et `Qualy.go`, `Tele.subject` pour la caméra).

Bilan après R9 : les 20 surcouches de R9 sont traitées : 18 absorbées, `15x-editor.js:500` retirée (code mort, masqué par `15ze-editor2.js` sur la même condition), `15zy-embranchement.js:107` déjà retirée en R6. `Game.drawResults` construit le tableau télé (`Game.resTable` : classement complet, mouvements depuis la grille, écart, meilleur tour, points, championnat) puis appelle dans l'ordre les compléments de chaque mode (`resQuick`, `resPractice`, `resSide`, `resPar`, `resModes`, `resSync`, `resScore`, `resHist`, `resDirt`, `resEndu`, `resDod`). `Game.resultsBack` commence par les retours propres à chaque mode (`backDirt`, `backHist`, `backEditor`, `backModes`, `backSide`, `backPractice`), qui rendent `true` quand ils prennent la main. En plus, hors des 9 méthodes suivies : les surcouches `onAgain` de `15j`, `15k`, `15v`, `15w`, `15zq`, `15zx` sont absorbées de la même façon (`Game.againDirt`… appelés par `Game.onAgain`) ; `onEnter` et `goHome` ferment eux-mêmes la célébration. Le podium (`15zf-extras.js`, `Podium`) ne pose plus aucune surcouche sur `startRace` ni `updateHud` ; il garde celle de `render`, attribuée à R12.

Bilan après R10 : hors des 9 méthodes suivies, la surcouche `openReplay` de `15zf-extras.js` (traces de pneus effacées avant le replay) est absorbée par `Game.openReplay`, qui reçoit aussi les extraits du résumé et du ralenti instantané. Le lot n'en ajoute aucune : les temps forts (`15zzi-temps-forts.js`) sont appelés depuis `Game.tickSystems`, `Game.processImpacts`, `Game.carOut`, `Game.onMech` et `Game.onPlayerLap`.

Bilan après R11 : aucune surcouche ajoutée. Le garage 3D (`15zzj-garage.js`) est appelé depuis `Game.render` (`Showroom.render`), `Game.openPanel` / `closePanel` / `panelAct` et `Game.applyPaint` (règlement de série). Les surcouches de `15q-custom.js` (`renderPanel`, `panelAct`, `playerLivery`, `catLivery`, `applyPaint`, `bindMeta`) existaient déjà ; le lot y change le contenu, pas leur nombre.

Bilan après R14 : `startRace`, `update` (devenu `Game.step`), `updateHud` et `settle` n'ont plus aucune surcouche. R14 absorbe ses 6 surcouches et, pour garder l'ordre d'exécution, celles qui les entouraient encore : `15l-ambiance.js` et `15zn-matieres.js` (attribuées à R12), `15zr-physique2.js` (R13), `15s-pitlife.js` et `15zj-strategie.js` (R2), plus trois qui ne figuraient pas dans ce relevé : `15t-tracks4.js` (sauts) et `15zw-monoplaces.js` (pénalités en secondes) sur `startRace`, `15zh-details.js` (détails des voitures) sur `step`. Les surcouches s'exécutaient dans cet ordre, gardé tel quel. Au début de `Game.startRace` : `penReset` (15zw), `carReset` (15zr), `tunReset` (15r). À la fin : `ambStart` (15l), `catsStart` (15p), `pitlifeStart` (15s), `airStart` (15t), `stratStart` (15zj), `trackStateStart` (15zn), `physStart` (15zr), `dirtStart` (15zx). `Game.step` commence par `CarDetail.frame` (15zh) et finit par `ambStep`, `catsStep`, `pitlifeStep`, `decorStep`, `stratStep`, `trackStateStep`. Les 40 courses de `races.js` sont identiques octet pour octet avant et après l'absorption. Restent, hors de ces quatre méthodes, les surcouches de `render` attribuées à R12 (`15zc-decor.js`, `15ze-editor2.js`, `15zf-extras.js`, `15zk-finitions.js`, `15zm-rendu2.js`, `15zn-matieres.js`).

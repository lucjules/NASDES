# Qualifications

## Ce que le joueur fait

Chaque partie de Grand Prix commence au garage : ta voiture dans ton box, ton pilote au volant, ton équipe autour. Pendant ce temps tu choisis :

- **ton train de pneus**, dans un stock limité (5 tendres, 2 moyens, 2 durs, et les pneus pluie s'il pleut) ;
- **le moment de sortir** : nombre de voitures en piste, temps qu'il reste pour lancer un tour ;
- **attendre plus vite** : le temps avance jusqu'à huit fois plus vite ;
- **voir la piste** : la retransmission suit les voitures lancées ; le même bouton ramène au garage.

`RENTRER` (ou la touche des stands) ramène au garage à tout moment. Après un accident, l'équipe répare et tu peux ressortir. Si une voiture arrive, le feu de sortie reste rouge quelques secondes.

Les adversaires sortent deux fois : une fois pour assurer, une fois vers la fin.

## Le garage, dans tous les sports

| Où | Ce qu'on voit |
| --- | --- |
| Circuit avec de vrais garages (Grand Prix, GT, prototypes, monoplaces, tourisme…) | Ton vrai box, celui du décor, ouvert sur la voie des stands et les tribunes |
| Kart, rallycross, monoplaces en ville | Une tente aux couleurs de ton équipe, à ta place dans les stands |
| Stock-car, camions, late models, anciennes, terre, legends | Une remorque ouverte et son auvent |
| Tondeuses, poids lourds en ville | Une camionnette |

C'est le monde de la course : même heure, même ciel, même pluie. Trois plans se relaient (de derrière, de devant, sur le pilote). Un écran donne le classement de la séance en direct.

Hors Grand Prix il n'y a pas de gomme à choisir : la première partie s'ouvre dans ton box et **le chrono attend que tu sortes** (`EN PISTE`, Entrée, A à la manette, ou le doigt). `PASSER` marche comme avant. Entre deux parties, l'écran des éliminés s'affiche devant ton box.

## Le stock suit jusqu'à la course

Un train utilisé garde son usure. Sur l'écran des résultats, on choisit la gomme du départ parmi ce qui reste, et les arrêts aux stands prennent dans le même stock. Sans qualifications, il n'y a pas de stock et tous les trains sont neufs.

## Selon l'époque (`rules` dans `js/05y-epoques.js`)

| `qualy` | Déroulement |
| --- | --- |
| `time` | une seule séance, le meilleur tour compte |
| `solo` | un tour chacun, seul en piste |
| `ko` | Q1, Q2, Q3 |

Les week-ends sprint (`sprint`) et les points de la course (`pts`) viennent aussi de l'époque. En sprint, les parties s'appellent SQ1, SQ2, SQ3, sont plus courtes et ont leur propre stock.

## Code

`js/15zzy-qualifs.js` (garage : `toGarage`, `out`, `garageTick`, `drawGarage`), `js/05z-trains.js` (stock), `js/15zze-weekend.js` (époque). Banc : `tools/harness/qualifs.js`, partie G.

`js/15zzyc-box.js` (`BoxQ`) : la scène du garage. `lieu` trouve ton box (`Track`, `CFG.pit`), `etape` construit une chose par image (voiture : `Podium.construit` ; décor : `Fete.kit` ; gens : `Perso` et `Profils`), `filme` place la caméra (appelée par `ChaseCam.update`), `tick` fait vivre la scène (`Tele.tick`). L'abri d'un sport sans garage est dans sa fiche : `abri` (`js/05z-sports.js`).

- Ta voiture de la scène est une copie : la tienne reste hors de la simulation (`gone`), les chronos et les tirages au sort ne changent pas.
- Trois ou quatre personnages seulement ; les gens du décor qui marchaient dans ton box s'effacent (`Garages.cede`).
- En qualifications, l'équipe d'une voiture qui n'est pas en piste n'est plus « triste » : avant, toute la voie des stands se tenait la tête.
- Pas de place pour des stands sur le circuit (`CFG.pit.none`), course en ligne ou écran partagé : la retransmission, comme avant.
- Un pilote automatique (commandes différentes de `Game.ctrlJoueur`, ou `G.player.ai`) sort tout seul : aucun banc n'attend devant le bouton.

Banc : `node tools/harness/garage-qualifs.js` (`--only=kart,gp --shots=dossier --lv=6 --sky=night --pluie --w=740 --h=360`).

## Les arrêts aux stands

`js/07-pit.js`. Revus en images et mesurés dans cinq sports (`node tools/harness/arrets.js --shots=dossier`) :

- les changeurs côté voie contournent le nez ou l'arrière (avant : ils traversaient la voiture) ;
- le ravitailleur branche son bec sur la vraie carrosserie, vers l'arrière, côté muret (`bouche` ; avant : dans le vide, à 86 cm d'une monoplace) ;
- celui qui n'a pas de roue à changer reste au muret (avant : planté côté voie, les bras ballants) ;
- les roues démontées restent par terre jusqu'au départ (avant : elles disparaissaient) ;
- le porteur du cric le tire avec lui (avant : le cric restait seul au milieu, puis disparaissait).

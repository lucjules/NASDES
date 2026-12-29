# Mode photo

Avant : tourner autour de la voiture, s'approcher, changer le zoom. Maintenant, un vrai appareil photo, en pause pendant une course ou dans un replay.

## Pour le joueur

- Où : Réglages, Graphismes, « Photo de la course » (course en pause), ou « Photo » dans la barre d'un replay, gardé ou non.
- Glisser sur l'image tourne, la molette ou deux doigts approchent, un simple appui choisit ce qui est net.
- Quatre onglets, chaque réglage agit seul :

| Onglet | Réglages |
|---|---|
| Caméra | zoom, distance, hauteur, place de la voiture dans l'image, inclinaison |
| Netteté | flou de l'arrière-plan, point net, flou de vitesse (la voiture nette, le décor filé) |
| Image | neuf filtres et leur force, luminosité, contraste, couleurs, chaleur, bords sombres, grain |
| Cadre | sept formats, cadre blanc, noir ou affiche (circuit, sport, pilote, date), logo, taille du fichier jusqu'à 3 840 points |

- « Cacher les réglages » laisse l'image seule ; un appui la rend. ◀ ▶ changent de voiture. Tout marche au clavier et à la manette
  (stick droit : tourner ; gâchettes : approcher).
- La caméra repart de zéro à chaque ouverture ; filtre, cadre, format et logo restent jusqu'à la fermeture du jeu.

## Comment ça marche (`js/09d-photo.js`)

- L'image est la moyenne de 16 à 160 dessins de la même scène. L'objectif bouge de quelques centimètres entre deux : ce qui est à la distance nette
  reste en place, le reste devient flou. Pour le flou de vitesse, les voitures et la caméra sont placées un peu avant ou après l'instant.
- Elle s'affine pendant qu'on la regarde (une à deux secondes), puis plus rien n'est redessiné. Enregistrer attend la fin.
- À la fin, une seule passe pour la lumière, les couleurs, le filtre et le grain. Le cadre et le logo sont dessinés par la même fonction à l'écran et
  dans le fichier.
- Sans aucun réglage, la photo est l'image du jeu, au point près. Elle prend toute la définition de l'écran, même si la course l'avait baissée.
- La course ne bouge pas : la place exacte de chaque voiture est remise (`c._ph`). En ligne, la course continue derrière ; le flou de vitesse est alors coupé.

## Corrigé au passage

- Photo depuis la caméra télé d'un replay : la voiture et la piste étaient coupées (la caméra télé éloigne le plan proche jusqu'à 12 m).
- Sur une portion de circuit sous zéro (Vallées, Plateau), la caméra flottait jusqu'à 20 m trop haut : elle suit maintenant la route.
- ◀ ▶ dans un replay passaient par les voitures absentes. En écran partagé, la photo ne suivait pas ses propres réglages.

## Pièges

- `Photo.begin(voiture)` seul (bancs d'images) : juste la caméra, sans réglages ni moyenne. `Game.openPhoto` : le vrai mode (`Photo.ui`).
- `Photo.N` impose le nombre de dessins : sans carte graphique, 160 prennent deux minutes.
- Un effet qui bouge tout seul (fumée, foule) doit être arrêté pendant la photo, sinon il devient flou : `Game.update` ne fait rien dans un replay en photo.

Vérifier : `node tools/harness/photo.js`

Pas essayé : une vraie carte graphique (le temps réel de la prise), un vrai téléphone, une vraie manette.

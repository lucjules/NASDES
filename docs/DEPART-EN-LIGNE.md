# Départ en ligne

Mis à jour le 24 décembre 2026.

## Ce qui n'allait pas

| Cause | Effet mesuré ou constaté |
|---|---|
| La durée des feux était gardée de la course d'avant, différente chez chacun | 4,1 s d'écart entre l'hôte et un joueur sorti d'une course à départ arrêté |
| Onglet déjà caché quand l'hôte lance : la piste ne se chargeait pas | les autres attendaient 40 s, puis le joueur partait seulement à son retour (20 s d'écart) |
| Chrono d'un retardataire compté depuis son arrivée | son temps de course était plus court que celui des autres |
| Machine restée figée : le temps perdu était oublié | chrono en retard jusqu'à l'arrivée |
| Anti-triche : l'empreinte d'un joueur très lent partait trop rarement | sous une image par seconde, un joueur honnête était exclu du salon |
| Anti-triche : un appareil figé quelques secondes rattrape ensuite son retard plus vite que l'horloge | vu comme une « adhérence impossible » : joueur honnête exclu. L'arbitre compte maintenant en temps vécu par la voiture (`S.u`, `w.late`, `js/15zzz-arbitre.js`) |
| Menu resté ouvert (peinture, réglages) au lancement | la course partait derrière le menu |
| Joueur revenu au salon pendant une course | il pouvait encore cliquer sur « Je suis prêt » |

Accélération truquée (×2,5) : elle passait en Grand Prix sur trois circuits et en Formule régionale au Pont, juste sous le seuil. L'arbitre compte maintenant aussi les accélérations un peu trop fortes mais répétées (plus de 1,2 fois la meilleure possible, 4 fois en 2 minutes ; `LON1` dans `js/15zzz-arbitre.js`). Aucun joueur honnête mesuré, appareil lent compris, ne dépasse 1,2.

## Ce que fait le jeu maintenant

- Dès le clic de l'hôte, le bouton « Je suis prêt » se ferme chez tous et affiche « La course est lancée ».
  L'hôte refuse aussi un « prêt » arrivé trop tard. Il se rouvre quand la course est finie pour tous.
- Qui entre dans le salon pendant une course attend la suivante.
- Les joueurs déjà dans le salon au lancement partent tous, prêts ou non, comme avant.
- Les feux durent le même temps pour tout le monde (`Game.startRace` remet `goTime` à sa valeur).
- Le chrono part de l'heure commune du départ (`NetRace.shift`) : un retardataire garde sa place sur la grille, mais son temps
  de course est celui des autres.
- Onglet caché au lancement : la course se charge et l'IA conduit jusqu'au retour du joueur.
- Les menus ouverts se ferment au lancement.

La version du réseau (`NET_VER`) passe à 4 : un joueur resté sur l'ancienne version doit recharger la page pour entrer dans un salon.

## Un joueur ne donne plus de nouvelles

En course, sans position reçue pendant 0,8 s, l'IA conduit la voiture concernée (`NetRace.relais`, `js/15zzv-salon.js`) : chez l'hôte pour un invité, chez les invités pour l'hôte et toutes les voitures
qu'il envoie. La liaison revient : la voiture suit de nouveau son pilote. Elle est déclarée perdue une dizaine de secondes plus tard : l'IA garde la voiture. En qualifications, l'hôte ne remplace
personne, pour ne pas chronométrer l'IA à la place d'un joueur. Banc : `en-ligne.js`, manche 3.

## Vérifier

`node tools/harness/synchro.js --skip=A` (départ commun, puis joueurs pas prêts).

Limite : essais faits avec trois navigateurs sur une même machine, sans carte graphique, pas avec de vrais téléphones.

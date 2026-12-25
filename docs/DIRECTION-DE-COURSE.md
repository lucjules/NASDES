# Direction de course

Fichier : `js/15zzzj-direction.js`. Pénalités et commissaires : `js/15c-rules.js`. Incidents et voiture virtuelle : `js/15z-incidents.js`.

## Enquêtes
En Grand Prix, une collision n'est plus jugée tout de suite. « Enquête en cours » s'affiche, puis la décision tombe 10 à 18 secondes après. Si le fautif passe l'arrivée avant, il est jugé sur la ligne et les secondes s'ajoutent à son temps. Ailleurs, la décision reste immédiate.

Les messages s'affichent seulement s'ils touchent le joueur, ses voisins au classement ou les six premiers.

## Voiture de sécurité virtuelle
- Conduite Réaliste : le joueur tient lui-même l'allure. L'écart affiché doit rester positif. Il a quatre secondes pour ralentir. Six secondes trop vite, ou un écart négatif au retour au vert : 5 s de pénalité (tolérance de 0,3 s).
- Conduite Arcade ou pilote automatique : la vitesse est limitée toute seule.

## Drapeau rouge
Tout le monde ralentit, puis la grille se reforme dans l'ordre de la course. Les tours de retard restent. Les voitures sont réparées. Le joueur a 14 secondes pour garder ses pneus ou en changer (touches 1 à 5, Entrée pour repartir). Puis les feux.
Le chrono de la course et la météo s'arrêtent pendant l'interruption (`R.tOff`, `R.wxT`).
Départs lancés et courses en ligne : reprise derrière la voiture de sécurité, comme avant.

## Selon l'époque
| Règle | Années 60 | Fin 70 | Années 80 | 2000 | 2010 | Depuis 2018 |
|---|---|---|---|---|---|---|
| Pénalités de course | aucune | aucune | passage par les stands | idem | idem | en secondes |
| Limites de piste | non | non | non | non | oui | oui |
| Voiture de sécurité | non | non | non | oui | oui | oui, et virtuelle |
| Radio | panneau sur la ligne | panneau | oui | oui | oui | oui |

Le faux départ et le contresens sont punis à toutes les époques. Sans voiture de sécurité : jaune local, ou drapeau rouge à partir de quatre voitures arrêtées.

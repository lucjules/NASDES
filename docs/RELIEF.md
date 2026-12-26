# Relief : route, bosses et pente

- **La route est toujours visible.** Le grand sol plat s'arrête au bord du terrain en relief (`trouerSol`, `js/05h-tracks3.js`). Avant, il passait dessous et recouvrait la piste dès qu'elle descendait sous 1,6 m : sept circuits avaient une partie de la route sous le niveau de l'herbe : elle disparaissait dans les descentes.
- **Pas de bosse sur le goudron.** Le champ `bumps` d'un circuit (8 m de long, 5 à 18 cm) est réservé à la terre et au rallycross. Les deux crêtes de la Boucle Sauvage sont plus longues.
- **La voiture se couche sur la pente.** `syncCar` (`js/05-car.js`) la pose sur ses deux essieux : hauteur et pente viennent des deux mêmes points de la route, au même instant. Avant, la pente arrivait un dixième de seconde après la hauteur, jusqu'à 7° d'écart à 160 km/h. `car.vb` est la part du dévers (adoucie), `car.vp` le total.
- **La caméra suit** (`js/09-camera.js`, `pente`) : complètement en vue capot et cockpit, en partie en poursuite.
- **Le Huit de la Foire** : la route va jusqu'au croisement (avant : 3 m d'herbe de chaque côté).

- **Freinage et virages** : seule la caisse plonge et se penche, les roues restent posées (`WheelRig.place`, `js/15zb-vehicules.js`). Souplesse par type de voiture dans `SUSP` (`js/05-car.js`), en degrés par g : presque rien pour un kart, beaucoup pour un camion monstre. Un nouveau type de caisse se règle là.

Banc : `node tools/harness/route.js` (79 circuits, environ une minute et demie en deux parts). `--circuits=vallees,bois` pour quelques-uns, `--niveau=0` pour la qualité basse.

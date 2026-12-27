# Flashback, replay et disques de frein

Pendant qu'on choisit l'instant, tout ce qu'on voit doit être de cet instant-là.

- **Hauteur.** Le replay (`js/09b-replay.js`) enregistre l'abscisse de chaque voiture sur la piste et, sur les circuits à sauts, la hauteur du vol et le cabrage. Avant : sur le Saut-de-Mouton, la voiture passait sur la mauvaise branche (8 m trop haut) ; sur les circuits à sauts, un rembobinage rapide des bosses la faisait décoller (jusqu'à 3 m).
- **Voiture reposée ailleurs** (drapeau rouge, remise en piste) : `js/15t-tracks4.js` oublie l'ancienne hauteur. Avant, la différence entre les deux endroits passait pour une vitesse, et tout le plateau s'envolait.
- **Disques rougis.** `Amb.brakesDraw` (`js/15l-ambiance.js`) les pose juste avant chaque image, sur la roue telle qu'elle est dessinée : suspension, saut, roue déplacée par un choc. Avant, ils restaient en l'air là où la voiture avait freiné. Leur chaleur fait partie de la copie du flashback.
- **Traces, débris, pièces tombées, cônes, voiture de sécurité, pneu crevé, tôle.** `show` et `showBody` (`js/15zzl-flashback.js`) montrent la copie la plus proche ; `showBack` remet tout si on annule. Avant, on voyait l'épave et ses débris avant l'accident.
- **Phares, ombres, pluie, lumière des tunnels.** `Game.followView` les fait suivre aussi pendant un replay, un ralenti ou un flashback.
- **Tôle rejouée.** Le journal des chocs note aussi les pièces arrachées, dans l'ordre. Une réparation ouvre un nouveau journal : revenir avant l'arrêt rend les bosses d'avant.
- **Roues pendant un replay** : elles gardent leur débattement, seule une voiture en tonneau ou sur le toit les fige.

Règle : tout nouvel objet placé dans le décor à partir d'une voiture doit être mis à jour dans `followView`, ou juste avant l'image ; sinon il reste figé pendant un flashback.

Banc : `node tools/harness/flashback.js`, `--cas=image`, `--cas=hauteur` ou `--cas=ecran` pour une seule partie.

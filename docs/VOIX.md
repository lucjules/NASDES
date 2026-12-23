# Les voix : ingénieur et commentateurs

Demande du 23 décembre 2026 : « un commentateur avec une voix à peu près humaine ». Avant, le navigateur lisait les textes avec la voix de
l'ordinateur. Maintenant, les phrases sont enregistrées à l'avance par une voix de synthèse neuronale.

## Ce qu'on entend
- **Sam**, ton ingénieur, à travers un filtre de radio. Il arrondit les nombres (« tu as trois secondes de marge ») ; le chiffre exact reste à l'écran.
- **Marc** décrit l'action, **Julie** explique. Ils nomment les pilotes dans des phrases entières, sans mots collés.
- Une seule voix à la fois. Le moteur et la musique baissent un peu pendant qu'elle parle.
- « Messages en course : Essentiels » : les commentateurs racontent seulement les grands moments (départ, changement de leader au plus une fois
  par minute, tonneau, dernier tour, arrivée), à la voix seule, sans encadré. « Tous » : ils parlent plus et leurs phrases s'affichent.
- Un pilote renommé ou un joueur en ligne : la phrase générale est dite (« Changement en tête de la course ! »).
- Les parties qui avaient les commentateurs sur « Texte » (l'ancien réglage de départ) passent une fois sur « Texte + voix ».
- Si les enregistrements ne peuvent pas être chargés (première partie hors ligne), la voix du navigateur prend le relais.

## Dans le code
- `js/14d-voix.js` : `Dire` choisit les phrases (`L` : ingénieur, `C` : commentateurs), `Voix` les charge et les joue.
- Un message sans nombre ni nom est dit tel qu'il est écrit dans `Chatter.RADIO` ou `Chatter.CAST` (`js/14b-audio2.js`).
- `voix/fr.json`, `voix/en.json` : la place de chaque phrase dans les paquets `.bin` (des MP3 mis bout à bout). Un paquet pour Sam, un pour les
  phrases générales des commentateurs, un par pilote. Un pilote n'est téléchargé que lorsqu'il entre dans les premiers.

## Changer ou ajouter une phrase
1. Modifier le texte, avec sa traduction anglaise.
2. `node tools/voix/liste.js` met à jour `tools/voix/phrases.json`.
3. Envoyer la branche : `.github/workflows/voix.yml` fabrique les phrases nouvelles et les ajoute à la branche.

Changer de voix : modifier `tools/voix/voix.json` (dix voix : M1 à M5, F1 à F5). `R` : Sam, `C0` : Marc, `C1` : Julie.

## Le modèle
[Supertonic 3](https://github.com/supertone-inc/supertonic), de Supertone : code sous licence MIT, modèle sous licence OpenRAIL. Le modèle n'est
pas dans le jeu, seulement les enregistrements. Chaque phrase est réécoutée par une reconnaissance vocale et refaite s'il manque un mot.

Vérification : `node tools/harness/voix.js`.

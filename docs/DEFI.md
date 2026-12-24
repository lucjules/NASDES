# Défier un ami : le lien « bats mon temps »

Code : `js/15zzzg-defi.js`. Banc : `node tools/harness/defi.js --out=/tmp/defi`.

## Pour le joueur

1. **Envoyer** : fais un temps au contre-la-montre, puis « Défier un ami sur ce temps » (aux résultats, ou à côté du record dans Contre-la-montre). Mets ton nom, copie le lien (sur téléphone : « Envoyer le lien » ouvre le partage) et colle-le dans un message.
2. **Recevoir** : le lien ouvre le jeu sur le défi : nom, circuit, catégorie, temps à battre. « Relever le défi » (ou Entrée) lance la course contre la voiture fantôme. À la toute première visite, le défi passe avant la bienvenue et le tutoriel.
3. **En course** : l'écart affiché en haut se compte contre le tour de l'ami. Au passage de la ligne, un message dit combien il manque, ou de combien il est battu.
4. **Après** : les résultats disent qui gagne, au centième, avec « Renvoyer le défi ».

« Plus tard » garde le défi dans la liste de Contre-la-montre. Lien ouvert pendant une course : elle continue, le défi attend à l'accueil.

## Comment ça marche

- Ni compte ni serveur : tout est dans le lien, après `#defi=`. Le navigateur n'envoie jamais cette partie au site.
- Le tour est allégé : un point sur quatre (0,48 s ; un sur deux pour la hauteur, à cause des bosses), au décimètre, puis une courbe repasse par les points. De 450 à 1 100 caractères au lieu de 3 000 à 8 000 avec les anciens codes `OVG1.`, qui marchent toujours.
- Une somme de contrôle refuse un lien coupé ou abîmé (« Ce lien de défi est incomplet »).
- Mêmes conditions pour tous : le contre-la-montre est déjà en conduite Arcade, sur piste sèche.

## Corrigé au passage

- Choisir un fantôme dans la liste faisait courir contre le plus rapide, pas contre celui choisi.
- « Nouveau record » et « Fantôme battu » étaient cachés aussitôt par « Tour n : … ».
- Le fantôme avançait par à-coups (jusqu'à un mètre) : ses points sont maintenant pris à l'instant exact.

## Limites

- Pas de défi sur un circuit dessiné dans l'éditeur : il n'existe pas chez l'ami.
- Un temps reçu par lien n'est pas vérifié contre la triche ; il ne va jamais au classement du monde.
- Jeu ouvert comme un simple fichier (`file://`) : pas de lien, l'écran le dit.

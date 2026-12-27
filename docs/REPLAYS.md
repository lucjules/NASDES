# Replays gardés

Avant : le replay d'une course disparaissait au départ suivant. Maintenant, une course se garde, se retrouve après avoir fermé le jeu, et s'efface.

## Pour le joueur

- À l'arrivée : « Garder le replay », à côté du résumé. Le même bouton, « Garder », est dans la barre du replay.
- À l'accueil : « Mes replays », visible dès qu'il y en a un. Pour chacun : circuit, catégorie, place, date, durée, taille, « Revoir » et « Effacer ».
- Revoir donne tout ce que donne le replay d'une course qui vient de finir : cinq caméras, vitesses, temps forts, choix de la voiture, photo.
- Effacer demande deux appuis. « Effacer tous les replays » aussi. « Tout effacer » (Réglages, Compte) les efface avec le reste.

## Place

| | Ordinateur | Téléphone |
|---|---|---|
| Nombre | 20 | 10 |
| Place | 60 Mo | 25 Mo |

Une course de 5 minutes à 20 voitures prend moins de 0,5 Mo. Quand c'est plein, le bouton demande « Remplacer le plus ancien ? » ; sans deuxième
appui, rien n'est effacé.

Les replays restent sur l'appareil : ils ne vont ni dans la sauvegarde, ni en ligne, ni dans l'export. Effacer les données du navigateur les efface.

## Comment ça marche (`js/15zzzo-replays.js`)

- Rangement : base IndexedDB `ovalia-replays`, deux tiroirs. `meta` : ce que montre la liste. `data` : les positions et le reste.
- `Replay.grab` rend le tampon de la course, `RepPack` le compresse : pas de 2 mm, puis seulement la variation de la vitesse. Dix fois plus petit.
- Gardé avec les positions : circuit, catégorie, époque, plateau des stands, modèle, couleurs, numéro, nom, sponsors et casque de chaque voiture,
  temps forts, chocs, ciel, pluie et piste mouillée tout au long de la course.
- Revoir : `Game.special = { id: 'rejeu' }`, un vrai `startRace` sur le même circuit, puis chaque voiture reprend son allure (`dress`), et
  `Replay.load`. À la fermeture, `goHome` remet une grille neuve. Rien n'est joué ni compté.
- Refusé proprement : circuit de l'éditeur effacé, circuit redessiné depuis (repère `sig`), autre version du format (`v`), replay abîmé.

## Corrigé au passage, pour tous les replays

- Le temps qu'il faisait suit la course (avant : toute la course se revoyait sous le ciel et la pluie de l'arrivée). Pas dans le ralenti
  instantané ni le flashback : la course continue derrière.
- ◀ ▶ ne passe plus par les voitures absentes du plateau.

## Ce qu'un replay gardé ne montre pas

Comme le replay d'une fin de course, il rejoue les voitures : ni débris, ni voiture de sécurité, ni commissaires sortis pour un accident.
Les carrosseries y sont neuves du début à la fin, sans bosses ni salissures.

## Pièges

- Le format a un numéro (`V`). Changer l'ordre ou le nombre de valeurs de `Replay.put`, ou un pas de `RepPack.Q`, demande un nouveau numéro.
- Le numéro de modèle n'est pas gardé tel quel, mais son rang dans l'époque (`mdlOut`) : ajouter des modèles ne change pas les vieux replays.
- Pendant un replay gardé, `Rejeux.now` est la fiche regardée. Un écran qui s'ouvre tout seul doit le vérifier.

Vérifier : `node tools/harness/replays-gardes.js` (ferme et rouvre vraiment le navigateur).

# Étoiles, niveau de joueur, trophées par catégorie

Janvier 2027, lot 1.7 de la grande refonte. Code : `js/13t-niveau.js`. Banc : `niveau`.

**La règle : l'argent en carrière, des étoiles dans tout le reste. Rien de tout cela ne rend plus rapide.**

## Les étoiles

| Arrivée | Étoiles |
|---|---|
| Victoire | 3 (2 s'il y a moins de quatre voitures) |
| Deuxième ou troisième | 2 |
| Plus loin | 1 |
| Seul en piste (chrono, leçon), ou moins de 45 s de course | 1 |
| Médaille nouvelle | 1 de plus par cran (bronze 1, argent 2, or 3, platine 4) |
| Duel gagné / tournoi gagné | 2 / 3 de plus |
| Championnat gagné | 5 de plus |
| Abandon, moins de 15 s, course annulée en ligne, essai du kart, rejeu | 0 |

Aucune étoile en carrière, ni dans ce qui s'y rattache (épreuve sur invitation, coupe d'intersaison, série parallèle, soirée d'hiver).

Une seule bourse pour tout le jeu (`meta.et` : `t` gagnées, `d` dépensées). Elle achète :
- les karts et les tenues du Kart fun (de 2 à 60) : page du Kart fun, ou garage › Mes voitures ;
- les éditions de catégorie (15), qui se gagnent toujours aussi avec trois victoires.

Un mode neuf n'a rien à écrire : `Game.settle` appelle `Progres.settle`. Pour dépenser : `Progres.pay(meta, prix)`, qui rend `false` s'il en manque.

## Le niveau de joueur

Discret : une ligne sur l'écran des résultats, et la salle des trophées. Aucune fenêtre, aucune annonce en course.
- Toutes les courses comptent, carrière comprise : 10 points par minute, plus 40 (victoire), 25 (podium) ou 15 (arrivée).
- Passer du niveau n au suivant demande 100 + 20 × (n − 1) points. Maximum : 50 (28 420 points, soit 400 courses environ).
- Lots : 2 gants argentés, 4 motif Vague, 5 kit de rue, 6 casque Torsade, 7 kit de rallye, 8 motif Éclats, 9 kit d'endurance, 10 casque Grande vague, 12 fumée arc-en-ciel, 13 motif Pixels, 15 motif Toile d'araignée, 16 gants néon, 18 jantes Disque ajouré, 20 casque Pixels, 22 motif Coulées de lave, 25 motif Soleil levant, 28 jantes Pétales, 30 motif Galaxie, 35 motif Écailles, 40 casque Galaxie, 45 motif Arc-en-ciel, 50 motif Diamant.
- Ajouter un lot : une ligne dans `LOTS`, et l'élément avec le besoin `niv_<niveau>` dans `LIVERY.PATTERNS` ou `CUSTOM.NEED`.

## Les trophées de catégorie

Quatre pour chacune des 25 catégories, et quatre pour le Kart fun : finir une course, en gagner une, dix, trente. Ils sont lus dans `meta.ct` (`[courses finies, victoires]`), jamais enregistrés à part. Une victoire très aidée compte comme une arrivée (même règle que les autres trophées).

Dans la salle, le mur des trophées a une page pour ceux du jeu, puis une par famille de voitures.

## La salle

L'écran **Tout** s'ouvre en premier : niveau, étoiles, coupes, records, éditions, une carte par catégorie, et les carrières arrêtées. Toucher une carte mène à ses trophées en 3D.

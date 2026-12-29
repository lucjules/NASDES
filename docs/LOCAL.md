# Le local de ton écurie

Cinq lieux, de la camionnette au siège. Ce n'est pas un compteur de plus : c'est l'usine de l'écurie (`career.rd.fac`), qu'on voit enfin.

| Niveau | Lieu | Ce qu'on y voit | Travaux |
| --- | --- | --- | --- |
| 1 | Camionnette | un fourgon à ton nom, ta tente, la caisse à outils de Sam, une glacière, le paddock autour | |
| 2 | Garage loué | parpaings, établi, coin café, un bureau, tes casiers, une étagère pour ta première coupe | 5 jours |
| 3 | Atelier | la grande salle, un bureau, une salle de pièces, le camion à tes couleurs | 8 jours |
| 4 | Usine | bureau d'études, soufflerie (ta voiture en maquette), simulateur, vitrine avec tes voitures | 12 jours |
| 5 | Siège | hall et visiteurs, musée et coupes, soufflerie, simulateur, terrasse sur la piste d'essai | 16 jours |

- **Le sport fixe le plafond** (`DEV_PROF[…].fac` + 1, cinq au plus) : en karting, l'atelier est ton plus grand local. Le Grand Prix permet un agrandissement de plus, au siège.
- **Pilote sous contrat** : il est chez son écurie, plus ou moins grande selon sa force. Rien à construire.
- **Une carrière d'avant** garde son usine : le niveau affiché suit ce qu'elle a déjà.

## Les travaux

Agrandir se paie d'un coup et ouvre un chantier : `rd.fw = { l : jours qui restent, n : durée }`. Tant qu'il dure, on voit l'échafaudage, les bâches et deux ouvriers (page Course
comprise), et la place ne sert à rien (`Dev.facLv`). Les jours passent avec Avancer ou une course ; un chantier à la fois ; l'hiver et un changement de sport le finissent.
Le jour dit, les jours s'arrêtent et une carte propose de visiter. `rd.fn = 1` : la nouvelle pièce attend sous une toile, qui tombe à la première visite.

## La visite (page Écurie et argent)

Chaque ancienne page est un endroit : la caméra y va, une fiche montre ce qu'on y décide. Les numéros des pages (`data-hs="money:svt"`…) n'ont pas changé, tous les liens du jeu marchent.

| Page | Camionnette | Garage loué | Atelier | Usine | Siège |
| --- | --- | --- | --- | --- | --- |
| Ton écurie | vue d'ensemble | idem | la caméra longe les pièces | idem | idem |
| Technique | caisse à outils | établi | salle de pièces | soufflerie | soufflerie |
| Pilotes | glacière | coin café | table de réunion | simulateur | simulateur |
| Commercial | camionnette | mur des partenaires | camion | vitrine | hall |
| Comptes | table pliante | bureau | bureau | bureau d'études | bureau d'études |
| Tes coupes | coffre du fourgon | étagère | armoire | étagère de la vitrine | musée |
| Les écuries, autres catégories | le paddock | grande porte | tableau blanc | mur d'écrans | terrasse |
| Mon pilote | porte arrière | casiers | casiers | casiers | casiers |

Glisser sur le décor tourne la caméra (sur la vue d'ensemble : la fait avancer). « Voir le local » cache la fiche.
Ce qui est exposé est vrai : tes coupes (championnats, victoires, podiums), une voiture par sport couru, tes sponsors, ton casque et ta combinaison.

## Le code

- `js/13s-local.js` (`Local`) : niveau, travaux, ce qui est exposé. Sans DOM.
- `js/06l-locaux.js` (`Locaux`) : les cinq décors. `Locaux.plan(niveau)` donne la place de chaque pièce. La voiture est en (0, 0, 0), les pièces s'ouvrent vers la gauche, sans mur côté caméra.
  Un meuble se dessine dans `K` ; ce qui éclaire (écran, ampoule), dans `E`.
- `js/15zzzq-local.js` (`Visite`) : `lieux(niveau, taille)` dit, pour chaque endroit, la caméra `c`, ce qu'elle regarde `a` et où se tient ton pilote `m` ; `gens` pose les personnages.
- `js/15zl-accueil.js` (`Showroom`) dessine le tout : `furnish` (panneaux, vitres, écran du simulateur, maquette), `expo` (voitures exposées), `shift` (la lumière suit la pièce).

Images : `node tools/perso/local.js dossier --cat=stock --niv=1,2,3,4,5 [--lieux=svt,svp] [--travaux] [--accueil] [--taille=390x844]`.
Banc : `node tools/harness/local.js` (niveaux, travaux, sauvegarde, chaque endroit a son nom, sa fiche, une vue dégagée et ses gens, l'anglais, le dévoilement).

## Coût

Décor seul : 46 000 à 98 000 triangles en qualité haute, 0,1 à 0,25 s à construire, une fois. Au siège, avec treize personnes, trois voitures exposées et deux passes d'ombre : environ
1,7 million de triangles par image en Hyper Max, 0,3 million en qualité basse. C'est un menu : aucune course ne tourne derrière. En réglage Auto, le garage baisse sa qualité tout seul.

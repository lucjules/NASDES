# Lot 4 · Matières, état de la piste, arbres

Ce que tu as demandé : « un BIEN meilleur qualité graphique pour TOUT (circuit, voiture…) », et un jeu « beaucoup plus
réaliste ». Le lot 3 a changé la lumière et le ciel ; ce lot change **ce qu'on voit au sol et autour** (asphalte, béton,
terre, herbe, arbres, relief) et ajoute **une piste qui vit pendant la course** (gomme et gravillons), qui compte
vraiment pour l'adhérence. Toujours sans fichier à télécharger, et sans rien à régler.

## Ce qui a changé pour le joueur
- **Matières** (Moyen et plus, avec le Rendu 2027) : chaque surface du décor est reconnue à sa couleur et reçoit le
  grain de sa matière, en coordonnées du monde (donc sur les 51 circuits et tous les décors d'un coup) :
  - **asphalte** : granulats (cailloux, joints), quelques fissures, grandes taches de réparation et d'usure ;
  - **béton** (murs, stands, bordures claires) : taches et coulures, fines fissures ;
  - **terre et sable** : mottes, cailloux ;
  - **herbe** : un vert moins « jouet » (un peu moins saturé), des plaques plus sèches, des brins près de la caméra,
    des **bandes de tonte** sur les terrains plats ;
  - les **peintures vives** (vibreurs, carrosseries, tribunes de couleur) ne sont pas touchées.
  - **Aucune répétition visible** : la texture est lue deux fois, tournée et décalée, et les deux lectures sont
    mêlées selon un motif de 20 m ; s'y ajoutent des taches de 40 m. Au loin, la texture se fond exactement dans la
    couleur d'avant (pas de scintillement, pas de couleur qui change avec la distance).
  - **Relief éclairé** en Haut et plus (plus marqué en Hyper Max) : les granulats et les mottes accrochent la lumière
    du soleil ; l'eau lisse le relief sous la pluie.
  - **Fini le grain « en carrés »** : l'ancien bruit faisait des petits carrés visibles sur l'asphalte et les lignes
    blanches ; avec le Rendu 2027 il est remplacé par la texture (il reste pour « Rendu 2027 : Non »).
- **État de la piste** (à tous les niveaux pour la conduite, visible en Moyen et plus) :
  - au départ, la **trajectoire est déjà gommée** par les essais (plus dans les virages qu'en ligne droite) ;
  - pendant la course, **chaque voiture gomme là où elle roule** : la trajectoire fonce au fil des tours, et
    s'élargit là où l'on se double ;
  - les pneus rejettent des **gravillons** (« billes de gomme ») **à l'extérieur des virages**, à côté de la
    trajectoire, et il y en a le long des bords ; les voitures qui roulent dessus les balaient peu à peu ;
  - **effet sur la conduite** (toutes les voitures, IA comprises) : la gomme donne jusqu'à **+3 %** d'adhérence,
    les gravillons en retirent jusqu'à **−6 %** ; sortir de la trajectoire pour doubler se paie dans les virages ;
  - **sous la pluie**, c'est l'inverse : la trajectoire gommée devient **la partie la plus glissante** (comme en vrai) ;
  - sur la **terre**, la trajectoire tassée se voit mais n'accroche pas plus ; les gravillons (le « bourrelet ») à
    l'extérieur glissent toujours.
- **Arbres** : 6 espèces au lieu d'un seul sapin (pin, sapin étroit, feuillu en plusieurs masses, peuplier, bouleau
  au tronc clair, buisson), chacune tournée et teintée à sa façon ; le feuillage s'assombrit vers le bas et dessous
  (lumière filtrée), y compris pour les arbres des décors de lieu (forêt, col…).
- **Relief** (col, forêt, désert…) : la limite entre l'herbe et la roche ondule au lieu de suivre une courbe de pente
  nette, avec une bande de terre nue entre les deux.

## Images
Captures faites avec `tools/harness/shots.js` (même circuit, même seconde, même angle), code du lot 3 puis code du
lot 4 : circuit routier, col de montagne, kartodrome et forêt, en Bas, Haut et Hyper, plus des gros plans de l'asphalte
et de la trajectoire après 10 tours. Les images ne sont pas dans le dépôt ; elles se refont avec
`node tools/harness/shots.js --out=captures --levels=2,4,5 --tracks=road,col,kart1,foret --tag=l4` (et la même
commande sur le commit du lot 3 pour l'« avant »).

Ce qu'on y voit, à mon avis :
- **Asphalte** : il n'est plus une couleur unie. De près on voit le grain des granulats, des réparations plus foncées
  et quelques fissures ; de loin, rien ne se répète et rien ne scintille. C'est le plus gros changement.
- **Herbe** : moins « fluo », avec des plaques plus sèches et des bandes de tonte autour des circuits ; elle ressemble
  enfin à une pelouse entretenue plutôt qu'à un tapis vert.
- **Murs et stands en béton** : taches et coulures discrètes, au lieu d'un gris parfait.
- **Trajectoire** : au départ, une bande légèrement plus foncée suit la bonne ligne ; après 10 tours elle est nette
  dans les virages, avec un liseré de gravillons à l'extérieur.
- **Arbres** : la forêt n'est plus une armée de sapins identiques ; feuillus, peupliers et bouleaux cassent la
  répétition, et le dessous des feuillages est plus sombre.
- **Bas** : quasiment rien ne change (voulu : c'est le niveau des petites machines).

## Grille de qualité
Mêmes 12 critères qu'au lot 3, notés par moi sur les captures, en Haut et en Hyper (seuls changent les critères
touchés par ce lot ; les autres gardent la note du lot 3).

| # | Critère | Haut lot 3 | Haut lot 4 | Hyper lot 3 | Hyper lot 4 |
|---|---|---|---|---|---|
| 2 | Matière | 1,5 | 2 | 2 | 2,5 |
| 3 | Répétition | 1 | 2 | 1 | 2 |
| 4 | Profondeur | 1,5 | 1,5 | 2,5 | 2,5 |
| 5 | Horizon | 2 | 2 | 2 | 2 |
| 7 | Détail proche | 1 | 1,5 | 1,5 | 2 |
| | **Moyenne des 12** | **1,63** | **1,83** | **1,96** | **2,17** |

Cibles du plan : Haut 1,8 (**atteinte**), Hyper 2,2 (presque : 2,17), Hyper Max 2,5 (pas notée, voir plus bas). Ce
qui manque encore pour l'Hyper : les proportions et le détail des voitures (lots 5 et suivants).

## Effet sur les courses (banc des 40 courses)
Le banc des 40 courses (`tools/harness/races.js`, 3 tours, IA seule, graine 1) a tourné sur le code du lot 3 puis
sur celui du lot 4, dans le même environnement :
- **0 erreur, 0 course non finie** des deux côtés ; durée totale identique (6 014 s contre 6 004 s simulées).
- **Meilleur tour du joueur** : écart moyen **−0,21 %**, médian **+0,18 %** ; 37 courses sur 40 restent dans ±3 %.
- Les 3 écarts plus grands viennent de la circulation, pas de l'adhérence : le huit (ovale en 8, −15,9 % : au lot 3,
  un accrochage au croisement avait gâché tous les tours), le grand routier (+4,3 %) et le désert (−5,4 %). Un écart de
  ±3 % d'adhérence suffit à changer qui croise qui ; le meilleur tour d'une seule course de 3 tours en dépend.

Conclusion : la gomme et les gravillons se sentent dans un virage pris hors trajectoire, sans changer l'équilibre
général des courses.

## Coût
Mesuré par `shots.js` sur la grille de départ (triangles, appels de dessin, textures), lot 3 → lot 4 :

| Niveau | Triangles | Appels de dessin | Textures |
|---|---|---|---|
| Bas | −0,1 à −0,4 % (arbres) | +0 à +1 | identique (6) |
| Haut | +1,0 à +4,4 % | +1 à +2 | +2 (texture de matière, carte d'état) |
| Hyper | −2,8 à +1,7 % | +0 à +2 | +2 |

La texture de matière est calculée une fois (moins d'un dixième de seconde au premier affichage) ; la carte d'état
est envoyée à la carte graphique une fois par seconde ; le ruban de la trajectoire ajoute un appel de dessin. Le
calcul de la gomme (16 cases × la longueur du tour, quelques opérations par voiture et par pas) ne se voit pas au
profileur.
**Ultra bas** : inchangé (super-ovale 69 507 triangles, kartodrome 2 67 036, sous la limite de 70 000).

## Où c'est dans le code
- `js/15zn-matieres.js` (nouveau, avant `16-main.js`) :
  - `Mat` : texture de détail 1024 × 1024 (512 sur téléphone) calculée une fois par la carte graphique au premier
    affichage (canaux : granulats, mottes, taches et fissures, brins d'herbe), avec sa moyenne par canal (point neutre
    du shader) ; `Mat.apply` (appelé par `Look.apply`) l'active en Moyen et plus avec le Rendu 2027.
  - `TrackState` : carte de l'état de la piste (16 cases en travers × jusqu'à 2 048 tranches le long du tour),
    trajectoire de référence calculée d'après la courbure (extérieur avant le virage, corde au milieu, extérieur en
    sortie), dépôt de gomme et de gravillons par chaque voiture (`step`, dans `Game.update`, même pas de temps que
    la physique : les courses restent reproductibles), adhérence au point (`gripAt`, multipliée dans `carPerf`, lue
    par la physique, l'IA et les aides), ruban d'affichage qui multiplie la couleur de la piste (`frame`).
- `js/04d-look.js` : `MATU` (réglages partagés), `MATFX` (reconnaissance des matières, deux lectures tournées,
  taches, herbe), `MATREL` (relief : normale perturbée d'après la hauteur de la matière).
- `js/04c-scenery.js` : les 6 espèces d'arbres. `js/05h-tracks3.js` : feuillage ombré des arbres de lieu, limite
  herbe / terre / roche du relief.

## Vérifié
- **Reproductibilité** : 10 courses rejouées deux fois (`tools/harness/determinism.js`) → 10/10 identiques au
  millième. La gomme suit le même pas de temps que la physique et n'utilise pas de hasard.
- **Ultra bas** : rien ne change (ni matière, ni ruban : la carte d'état n'agit que sur l'adhérence).
- **Banc des 40 courses** : 0 erreur, 0 course non finie (voir plus haut).
- **Gomme** (script de mesure, ovale court, 16 voitures, 15 tours) : la gomme moyenne de la piste passe de 0,097 au
  départ à 0,136 au 15e tour (la trajectoire s'élargit et fonce), les gravillons passent de 0,107 à 0,086 en moyenne
  (balayés par les voitures) mais montent de 0,351 à 0,393 à l'extérieur des virages. Adhérence : de 0,978 (sur les
  gravillons) à 1,015 (au cœur de la trajectoire). À l'image, la trajectoire est nettement plus foncée après 10 tours.
- **Pluie** : au point le plus gommé, l'adhérence passe de 1,0122 au sec à 0,9817 sur piste mouillée : c'est bien la
  partie la plus glissante.
- **Terre** : la trajectoire se voit, mais l'adhérence n'y monte pas ; le bourrelet extérieur glisse.
- **Changement de réglage en course** : en pleine course sur le routier, enchaîné Haut → Rendu 2027 Non → Oui →
  Bas → Hyper → Ultra bas → Hyper Max → Moyen sans/avec Rendu 2027 : la matière, le relief et le ruban de trajectoire
  s'allument et s'éteignent comme prévu (relief 0,7 en Haut et Hyper, 1 en Hyper Max, aucun en Moyen), sans
  recharger, 0 erreur.

## Ce que je n'ai pas fait, et pourquoi
- **Bibliothèque de textures complète** (asphalte en 3 états, argile, gravier, sable, neige, glace séparés) : une
  seule texture à 4 canaux sert à tout, choisie d'après la couleur de la surface. Sable et argile prennent les mottes
  de la terre, la neige et la glace le grain du béton. Des textures dédiées demanderaient de distinguer les surfaces
  dans la géométrie du décor (aujourd'hui, seule la couleur les distingue) : à refaire avec l'« atelier » de
  génération, qui n'existe pas encore.
- **Relief par parallaxe** (Hyper Max) : le relief est un relief d'éclairage (la normale est perturbée), pas un vrai
  décalage de la texture ; la parallaxe demande des coordonnées de texture et des tangentes que la géométrie fusionnée
  du décor n'a pas.
- **Humidité et traces dans la carte d'état** : l'humidité reste celle de toute la piste (`Weather.wet`) avec la bande
  qui sèche du jeu (15l-ambiance.js) ; les traces de pneus sont celles qui existaient déjà. Une humidité par endroit
  (flaques qui changent l'adhérence) irait avec la météo du lot 7.
- **Vibreurs et lignes usés, grillages détaillés** : les lignes et vibreurs prennent la gomme et les taches, mais pas
  d'usure propre ; les grillages ne changent pas.
- **Herbe au vent, horizon en couches** : l'herbe et les arbres sont fusionnés dans la géométrie du décor, sans
  repère pour savoir ce qui doit bouger ; il faudrait les sortir de cette géométrie (coût en appels de dessin).
  L'horizon reste celui d'avant (montagnes et collines).
- **Hyper Max non noté** : les captures de la grille sont en Haut et Hyper ; l'Hyper Max ne change que le relief
  (plus marqué) et la taille des ombres, et la machine de test (sans carte graphique) le rend trop lentement pour
  une série de captures comparable.
- **Herbe « 3D »** (brins en relief au bord de la piste) : l'herbe est une texture sur le sol, pas des brins ; des
  brins en géométrie coûteraient trop d'appels de dessin sur 51 circuits.

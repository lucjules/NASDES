# Six nouveaux circuits (lot 5)

Demande du 23 décembre 2026 (question 23) : « il manque surtout des circuits ». Code : `js/05s-circuits8.js`, décors : fin de `js/15zzzb-lieux.js`.

## Ce qui manquait

33 circuits en GT et 27 en Grand Prix, mais 4 ou 5 en terre, rallycross, Legends et Super-modifieds. Aucun grand triangle, aucun aérodrome,
aucun volcan. Huit circuits étaient aussi prévus pour la **Formule régionale** sans jamais y arriver : la catégorie était créée après leur
ajout. Elle passe de 5 à 15 circuits, avec les deux nouveaux.

## Les circuits

| Circuit | Longueur | Ce qu'il a de particulier | Catégories |
|---|---|---|---|
| Triangle des Moulins | 3,8 km | trois virages différents (14°, 8°, 6° de dévers), un moulin dans chacun | stock-car, camions, anciennes, monoplaces ovales |
| Petit Ovale de la Gare | 0,9 km | en forme d'œuf : un bout large, un bout serré plus relevé ; train et gare | late models, Legends, Super-modifieds, midgets, camions |
| Terre du Vieux-Chêne | 1,1 km | terre battue, ligne des stands coudée ; grange et silos | Modifieds, sprint cars, midgets, camions, camions monstres |
| Rallycross des Sables | 1,0 km | désert, terre et asphalte, saut, tour joker | rallycross, camions monstres |
| Aérodrome de Clairvent | 3,7 km | plat, large, béton clair, grands freinages ; hangars, avions, tour de contrôle | GT, endurance, hypercars, Formule électrique, Formule régionale, drift |
| Circuit du Mont-Cendre | 4,3 km | 44 m de dénivelé, S rapides, un volcan au-dessus de la piste | Grand Prix, GT, endurance, hypercars, Formule régionale |

## Règles à suivre pour un prochain circuit

- Dessiner par points de passage avec `tools/fermer-circuit.js`, puis contrôler un tracé de Grand Prix avec `tools/audit/virages.js`.
- L'ajouter aux catégories avec `addTracks`, après la création de la catégorie. Il entre alors aussi dans `NEW_ROUNDS` : une saison déjà
  commencée garde son calendrier, le circuit arrive à la saison suivante (`calC`). Un prochain lot de circuits devra avoir son propre numéro.
- Toujours ajouter à la fin de `TRACK_ORDER` : le réglage « Circuit » est sauvegardé par numéro.
- Régler `lapEst` d'après de vraies courses : `node tools/harness/races.js --tracks=…`.
- Les classements du monde attendent une ligne par catégorie et circuit dans la base en ligne (`supabase/`). Ces circuits n'y sont pas encore,
  comme les 14 précédents : le chrono y reste local.

## Mesures (rendu logiciel, niveau Très haut)

27 courses, une par catégorie et par circuit : toutes finies, aucun abandon, aucune erreur. Triangles au départ : Mont-Cendre 1 266 000
(Hautes-Crêtes : 1 317 000), Triangle des Moulins 951 000 (Trois-Croix : 963 000), Gare 660 000 (Ovale sous projecteurs : 695 000).

## Grands tracés du Grand Prix (`js/05sa-grands-traces.js`)

14 des 28 circuits offerts au Grand Prix faisaient moins de 3,3 km (le plus court : 1,8 km). Les vrais vont de 3,3 à 7 km.

- Ces 14 circuits (`GP_COURTS`) ne sont plus proposés en Grand Prix. Les autres séries les gardent.
- Huit lieux y reviennent en grand tracé : Vallon, Ville de nuit, Quartier des Halles, Docks du Levant, Port-Azur, Mirage, Viaduc des Gorges,
  Col des Aiguilles, de 3,5 à 4,5 km. Même dessin et même décor : `grandir` allonge les droites et garde le rayon des virages.
- Le Grand Prix a donc 22 circuits. Une saison déjà commencée garde les siens (`calG`), les nouveaux arrivent à la saison suivante.

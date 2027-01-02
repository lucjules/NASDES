# Circuits du fun

Des circuits impossibles, bâtis pour s'amuser. Ils se choisissent en tête de liste dans **Course fun** et **Kart fun**.
Ils ne comptent ni dans les 87 circuits, ni dans la carrière, ni dans les classements. Pas encore proposés en ligne.

| Circuit | Ce qu'on ne trouve nulle part ailleurs | Passage secret |
| --- | --- | --- |
| La Chambre Géante | un looping en plastique tenu par des cubes ; la piste passe sous le lit ; deux ballons de plage barrent la route | un tube en carton relie deux lignes droites |
| La Foire aux Vertiges | la piste est un grand huit, avec montée, chute et vrille ; des tasses tournent sur la route | le train fantôme |
| Station Orbitale Vega | presque pas de gravité, des sauts au-dessus du vide, un anneau où l'on roule au plafond | un trou de ver |
| Le Récif de la Baleine | on entre par la bouche d'une baleine et on ressort sous sa queue | une épave |
| La Fabrique Sucrée | des tapis roulants poussent de côté, des presses tombent en cadence, la crème fait des vagues | un tuyau |
| Le Manoir des Soupirs | la piste traverse la salle de bal au plafond | un tunnel |
| Le Mont Grondant | la piste s'effondre un peu plus à chaque tour | un tunnel de lave |
| La Banquise Folle | un toboggan de glace balance d'un mur à l'autre ; des plaques se détachent | un tube de glace |
| Les Toits de Hauteville | de grands sauts d'immeuble en immeuble, la rue 70 m plus bas ; une boule de démolition | un tube de toit à toit |
| Les Égouts Radieux | on roule sur les parois d'un tuyau géant, avec un tour complet | un tuyau rouillé |
| Le Temple de Zamoa | des boules de pierre roulent vers les voitures dans le couloir du temple | une galerie derrière la cascade |
| L'Arc-en-Ciel | une route en arc-en-ciel, un looping devant le soleil | un tube de nuage |
| Le Grand Frigo | la piste traverse un gruyère grand comme un immeuble | un tube orange |
| La Bibliothèque de Minuit | la piste roule à la verticale sur le dos des livres | un tapis roulé |
| Le Cœur de l'Horloge | un balancier géant passe au ras du sol ; vrille dans une roue dentée | un tuyau de cuivre |
| Pixel Panique | les dalles de la piste s'allument et s'éteignent | un tube de néon |

## Comment ça marche

- La course roule toujours à plat, sur le tracé vu du dessus. Seule l'image est pliée (`Fou.plie`, `js/05sg-circuits-fous.js`) : juste avant chaque image, les voitures, les objets et la caméra prennent leur vraie place dans le looping. La physique, les adversaires, le flashback et les fusées n'ont donc rien à savoir.
- `Fou.at(s, lat, h)` donne un point de la route tel qu'on le voit ; `Fou.haut(s, lat)` donne le dessus de la route. Tout nouvel objet posé sur la piste doit passer par là.
- Le décor est dans `js/05sh-lieux-fous.js`, chargé à la demande (paquet `fous`). Il ne doit toucher ni à `TRACKS`, ni à `DISC`, ni à `CAT`, ni à `CFG` : l'anti-triche les scelle au chargement.

## Ajouter un circuit

1. Tracer le plan : `plan: [[x, y, rayon], …]`, une liste de coins. Le côté n devient le segment 2n ; le départ est au milieu du premier.
2. L'écrire avec `fou('nom', {…})` dans `js/05sg-circuits-fous.js`. La fiche `fou` décrit les `plis` (looping, route qui tourne), `trous`, `sauts`, `pieges`, `passages`, `tapis` et `lune` ; l'en-tête du fichier dit tout.
3. Écrire son décor : `LIEU.nom(c)` et ses couleurs `STYLE.nom` dans un des fichiers `js/05sh` à `js/05sl` (paquet `fous`).
4. Regarder : `node tools/audit/fous.js --out=/tmp/fous --tracks=nom --vues=ciel,s4_0.5` (segment 4, à la moitié).
5. Essayer : `node tools/harness/fous.js --only=nom --fun`. Le banc vérifie que rien ne traverse la route, que tout le monde finit en trois minutes environ, et que passages, vides, sauts et pièges marchent.
6. Ajouter une ligne au tableau.

Règles : un nom inventé ; une course d'environ trois minutes ; au moins un passage secret ; un seul grand moment par circuit, qu'on voit de loin.

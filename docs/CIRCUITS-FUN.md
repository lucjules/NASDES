# Circuits du fun

Des circuits impossibles, bâtis pour s'amuser. Ils se choisissent en tête de liste dans **Course fun** et **Kart fun**.
Ils ne comptent ni dans les 87 circuits, ni dans la carrière, ni dans les classements. Pas encore proposés en ligne.

| Circuit | Ce qu'on ne trouve nulle part ailleurs | Passage secret |
| --- | --- | --- |
| La Chambre Géante | un looping en plastique tenu par des cubes ; la piste passe sous le lit ; deux ballons de plage barrent la route | un tube en carton relie deux lignes droites |

## Comment ça marche

- La course roule toujours à plat, sur le tracé vu du dessus. Seule l'image est pliée (`Fou.plie`, `js/05sg-circuits-fous.js`) : juste avant chaque image, les voitures, les objets et la caméra prennent leur vraie place dans le looping. La physique, les adversaires, le flashback et les fusées n'ont donc rien à savoir.
- `Fou.at(s, lat, h)` donne un point de la route tel qu'on le voit ; `Fou.haut(s, lat)` donne le dessus de la route. Tout nouvel objet posé sur la piste doit passer par là.
- Le décor est dans `js/05sh-lieux-fous.js`, chargé à la demande (paquet `fous`). Il ne doit toucher ni à `TRACKS`, ni à `DISC`, ni à `CAT`, ni à `CFG` : l'anti-triche les scelle au chargement.

## Ajouter un circuit

1. Tracer le plan : `node tools/fermer-circuit.js` ferme une liste de points en segments.
2. L'écrire avec `fou('nom', {…})` dans `js/05sg-circuits-fous.js`. La fiche `fou` décrit les `plis` (looping, route qui tourne), `trous`, `sauts`, `pieges`, `passages` et `lune` ; l'en-tête du fichier dit tout.
3. Écrire son décor : `LIEU.nom(c)` et ses couleurs `STYLE.nom` dans `js/05sh-lieux-fous.js`.
4. Regarder : `node tools/audit/fous.js --out=/tmp/fous --tracks=nom --vues=ciel,s4_0.5` (segment 4, à la moitié).
5. Essayer : `node tools/harness/fous.js --only=nom --fun`. Le banc vérifie que rien ne traverse la route, que tout le monde finit en trois minutes environ, et que passages, vides, sauts et pièges marchent.
6. Ajouter une ligne au tableau.

Règles : un nom inventé ; une course d'environ trois minutes ; au moins un passage secret ; un seul grand moment par circuit, qu'on voit de loin.

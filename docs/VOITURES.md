# Les voitures : plusieurs modèles par catégorie

Avant, toute la grille d'une catégorie avait la même carrosserie. Dans les séries où plusieurs constructeurs s'affrontent en vrai, chaque écurie engage maintenant un modèle. Code : `js/05s-modeles.js`. Banc : `node tools/harness/modeles.js`.

## Les modèles

Constructeurs et noms inventés, partagés entre les catégories : Morvane, Valdoro, Rheinau, Redstone, Kitano.

| Catégorie | Modèle | Ce qui le distingue | Moteur |
|---|---|---|---|
| GT | Morvane Tempête (d'origine) | long capot | V8 à l'avant |
| GT | Valdoro Vespro | berlinette basse, lames sur le moteur | V10 au milieu |
| GT | Rheinau Habicht | toit rond, phares ronds, hanches larges | six cylindres à plat à l'arrière |
| GT | Redstone Bison | haute et carrée, grosse calandre | gros V8 à l'avant |
| Hypercars | Morvane Zénith (d'origine) | dérive dorsale, grand aileron | V12 |
| Hypercars | Valdoro Ombra | pas d'aileron, deux petites dérives | V6 turbo |
| Hypercars | Kitano Raijin | ailes carrées, prise d'air de toit, aileron en pont | V8 turbo |
| Drift | Kitano Sora (d'origine) | coupé à malle | six cylindres turbo |
| Drift | Kitano Hachi | petit coupé à hayon, phares escamotables | quatre cylindres |
| Drift | Rheinau Kombi | un break de famille | V8 |
| Rallycross | Morvane Cigale (d'origine) | compacte haute | turbo |
| Rallycross | Valdoro Puce | toute petite, toute ronde | turbo |
| Rallycross | Kitano Yama | berline à malle, prise d'air de capot | turbo |

Les séries à voiture unique (Formule régionale, Formule électrique, karting…) gardent une seule voiture, comme en vrai. Les séries américaines viendront dans un second lot.

## Règles

- **Un modèle ne change ni la vitesse, ni la tenue de route, ni la taille pour les chocs.** Il change la carrosserie, l'emplacement du moteur (fumée, feu), les feux et le son. Les vraies séries font pareil avec l'équivalence des performances. Ce sont les écuries (`js/13j-concepts.js`) qui rendent une voiture meilleure en ligne droite ou en virage. Les records, les fantômes et la course en ligne restent donc comparables.
- **Les deux voitures d'une écurie ont le même modèle**, toujours le même d'une course à l'autre (`Modeles.ofTeam`).
- **Le joueur conduit la voiture de l'écurie qui l'emploie**, en carrière comme en course rapide pour une écurie. Sans écurie, ou pilote-patron, il choisit la sienne : flèches sous la voiture en course rapide, ou onglet Voiture du garage. Le pilote-patron impose son choix à son écurie.
- « Voitures identiques » (options avancées) : toute la grille a le modèle du joueur.
- En ligne, chacun voit le modèle choisi par les autres.
- Le choix est gardé dans `meta.mdl`, une valeur par silhouette ; une valeur inconnue revient à la voiture d'origine.

## Ajouter un modèle

1. Une ligne dans `MODELES` : nom, description, puis si besoin moteur (`eng`), phares (`lamp`) et feux stop (`brake`), en mètres depuis le centre.
2. Un dessin dans `DRAW` (par exemple `gt4`). Les roues restent où elles sont sur la voiture d'origine.
3. Un moteur du même nom dans `js/14c-moteurs.js` si le son change.
4. La traduction de la description dans `js/00c-lang-en-2027.js`.
5. Le banc, puis `tools/audit/silhouettes.js` et `tools/audit/numeros.js` si la silhouette d'origine a changé.

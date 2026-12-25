# Les voitures : plusieurs modèles par catégorie

Avant, toute la grille d'une catégorie avait la même carrosserie. Dans les séries où plusieurs constructeurs s'affrontent en vrai, chaque écurie engage maintenant un modèle. Code : `js/05s-modeles.js`. Banc : `node tools/harness/modeles.js`.

## Les modèles

Constructeurs et noms inventés, partagés entre les catégories : Morvane, Valdoro, Rheinau, Redstone, Kitano, Halcyon, Ironwood.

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
| Stock-car | Redstone Grizzly (d'origine) | haute et carrée | V8 |
| Stock-car | Halcyon Breaker | nez plongeant, toit fuyant | V8 |
| Stock-car | Ironwood Rapid | grande calandre droite, vraie malle | V8 |
| Camions | Redstone Hauler (d'origine) | tout en angles | V8 |
| Camions | Ironwood Timber | double cabine moderne | V8 |
| Camions | Halcyon Drover | vieux pick-up rond, ailes séparées | V8 |
| Anciennes | Redstone Sultan (d'origine) | coupé rond | V8 |
| Anciennes | Halcyon Condor | nez en pointe, aileron géant | V8 |
| Anciennes | Ironwood Baron | longue berline carrée, phares superposés | V8 |
| Late models | Redstone Flint (d'origine) | caisse en coin | V8 |
| Late models | Ironwood Splinter | nez au sol, poupe très haute | V8 |
| Derby | Redstone Grizzly 78 (d'origine) | berline cabossée | V8 |
| Derby | Ironwood Familiale | long break cabossé | V8 |
| Camions monstres | Redstone Goliath (d'origine) | pick-up | V8 |
| Camions monstres | Ironwood Mammouth | fourgon | V8 |
| Voitures de tourisme | Morvane Bourrasque | berline à malle, grand aileron | quatre cylindres turbo |
| Voitures de tourisme | Valdoro Lesto | compacte à hayon, aileron au bout du toit | quatre cylindres turbo, plus aigu |
| Voitures de tourisme | Kitano Hayai | nez bas, toit fuyant, bandeau de feux | quatre cylindres turbo, plus grave |
| Poids lourds | Rheinau Kolossal | cabine avancée, haute et carrée | six cylindres diesel |
| Poids lourds | Redstone Convoy | long nez, chromes, deux grandes cheminées | six cylindres diesel |
| Poids lourds | Morvane Cyclope | cabine ronde, pare-brise géant | six cylindres diesel |

Les séries à voiture unique (Formule régionale, Formule électrique, karting…) gardent une seule voiture, comme en vrai. Dans les séries américaines, tous les modèles d'une catégorie ont le même V8, donc le même son : c'est ainsi en vrai.

Stock-cars et camions sont dessinés un peu plus longs, puis raccourcis à leur taille réelle (`FIT_Z`, `js/15zu-ovales.js`) : `lamp` et `brake` se donnent à la taille finale.

## Règles

- **Un modèle ne change ni la vitesse, ni la tenue de route, ni la taille pour les chocs.** Il change la carrosserie, l'emplacement du moteur (fumée, feu), les feux et le son. Les vraies séries font pareil avec l'équivalence des performances. Ce sont les écuries (`js/13j-concepts.js`) qui rendent une voiture meilleure en ligne droite ou en virage. Les records, les fantômes et la course en ligne restent donc comparables.
- **Les deux voitures d'une écurie ont le même modèle**, toujours le même d'une course à l'autre (`Modeles.ofTeam`).
- **Le joueur conduit la voiture de l'écurie qui l'emploie**, en carrière comme en course rapide pour une écurie. Sans écurie, ou pilote-patron, il choisit la sienne : flèches sous la voiture en course rapide, ou onglet Voiture du garage. Le pilote-patron impose son choix à son écurie.
- « Voitures identiques » (options avancées) : toute la grille a le modèle du joueur.
- En ligne, chacun voit le modèle choisi par les autres.
- Le choix est gardé dans `meta.mdl`, une valeur par silhouette ; une valeur inconnue revient à la voiture d'origine.

## Ajouter un modèle

1. Une ligne dans `MODELES` : nom, description, puis si besoin moteur (`eng`), phares (`lamp`), feux stop (`brake`), cheminées (`stack`) et place de la vue Capot (`hood` : hauteur, avant), en mètres depuis le centre.
2. Un dessin dans `DRAW` (par exemple `gt4`). Les roues restent où elles sont sur la voiture d'origine.
3. Un moteur du même nom dans `js/14c-moteurs.js` si le son change.
4. La traduction de la description dans `js/00c-lang-en-2027.js`.
5. Le banc, puis `tools/audit/silhouettes.js` et `tools/audit/numeros.js` si la silhouette d'origine a changé.

## La stock-car (finitions, lot 2)

`js/05t-stockcar.js` dessine les trois modèles : une carrosserie creuse, décrite par quelques courbes (`SPEC`), au lieu d'un bloc plein.

- Portières, capot, malle et joints ; passages de roues garnis ; phares doubles et feux dans leur logement ; lame avant sur ses tirants ; essuie-glaces.
- Les roues tiennent dans la caisse (avant : 5 cm dehors). La limite des deux couleurs suit la carrosserie et passe par la face avant.
- Dès le détail 3 (Très haut), les vitres sont transparentes : arceau, baquet, harnais, planche de bord, volant, pilote. En dessous, vitres teintées.
- Triangles par voiture : 1 440 (Bas), 2 400 (Moyen), 6 800 (Haut), 14 400 (Très haut), 21 000 (Hyper Max).
- `CarLOD.park`, le temps d'une construction : voiture au garage, sans pilote (toutes les catégories) ; `off` : numéro de la roue démontée (stock-car).
- Pour voir une voiture de près sans lancer de course : l'accueil et la page « Course » de la carrière la montrent toujours au moins au détail 3.

## Les monoplaces (finitions, lot 5)

`js/05u-monoplaces.js` dessine le Grand Prix (`f1`), la Formule régionale (`fr`), les monoplaces d'ovale (`indy`), la Formule électrique (`fe`) et les super-modifieds (`smod`).

- Coque, capot moteur, pontons et fond plat sont des surfaces décrites section par section (`SPEC`) : pour changer une forme, on change une ligne de nombres.
- Le cockpit est un vrai trou, avec son bourrelet, son baquet, son volant et son pilote (bras, gants, harnais). Entrées d'air creuses, ouïes, diffuseur, suspensions, écopes de frein.
- Ailerons profilés à plusieurs éléments, dérives découpées. Le volet mobile du Grand Prix (`FLAP`) est lu par `drsFlap` (`js/05f-gp.js`) : le déplacer se fait à un seul endroit.
- Roues : jante creuse, disque derrière les rayons. `WHEEL_LOG` porte `own` (la roue dessine déjà son disque : `15zh-details.js` n'en ajoute pas) et `gx` (place du disque, pour la lueur au freinage).
- Le ponton s'arrête dans l'épaisseur de la coque (`xin`), sinon il traverse le cockpit.
- Super-modified : moteur V8 à l'air décalé à droite, cage, aileron géant.
- Tailles, essieux, place du casque et performances n'ont pas changé.
- Triangles par voiture (Bas, Moyen, Haut, Très haut, Hyper Max), Grand Prix : 1 950, 3 800, 7 400, 16 100, 27 800 ; super-modified : 1 100, 2 600, 5 800, 13 600, 20 700. Les autres sont entre les deux.
- Budget (`rendu.js --budget`, 30 Grand Prix en piste) : tenu en Moyen et Haut ; en Très haut et Hyper, 13 % à 50 % au-dessus (Très haut l'était déjà avant). La vraie grille compte 20 voitures.

# 06 · Les circuits et leurs décors

> Base : README (20 circuits d'origine, 8 + 10 lieux d'OVALIA 3, 7 kartodromes d'après `AUDIT_3.md`, 2 ovales de terre, 2 rallycross, Saut-de-Mouton, éditeur de circuits avec 10 décors, 3 revêtements, 4 reliefs), `AUDIT_3.md`, `AUDIT_5.md` (ponts), `AUDIT_6.md` §10 (style simple). Les circuits d'origine **non nommés** dans la doc (une vingtaine d'après le décompte de 41) sont à lister au lot 0.
>
> **Principe** : chaque circuit garde son **tracé** et son **nom**. Je refais **l'habillage** : revêtement, bordures, décor, lumière, objets. Le tracé n'est modifié que si la fiche de réalité l'exige (par exemple, un circuit trop court pour la catégorie).

## 1. Éléments communs à tous les circuits

| Élément | Je veux |
|---|---|
| **Revêtement** | Asphalte **en couches** (neuf, usé, réparé), joints de coupe, fissures, **trajectoire de gomme** [carte d'état de piste, `04-graphismes.md` §2.8], taches d'huile aux stands, **lignes blanches écaillées**. Béton à joints, terre avec **ornières**, glace, gravier. |
| **Bordures (vibreurs)** | Rouge et blanc, peinture écaillée par endroits, hauteur variable, **bosses sonores et visuelles**. |
| **Zones d'échappatoire** | Herbe, **gravier** (bac à gravier), **asphalte de dégagement**, **murs de pneus** [DOC], **bottes de paille** [DOC]. Chaque matériau a sa texture, ses particules et son son. |
| **Protections** [DOC] | Béton, murs absorbants, rails, pneus, paille, cônes : **épaisseurs, joints, traces de peinture, impacts accumulés** après les chocs. |
| **Grillages** | Hauts grillages de protection devant les tribunes, **panneaux publicitaires** (marques **inventées**). |
| **Tribunes** | 3 modèles (couverte, gradins, tertre) ; **foule 3D** [DOC] aux niveaux Hyper+ ; **drapeaux** ; **parasols** par temps sec, **parapluies** par pluie. |
| **Bâtiments de stands** | Garages ouverts, **toit à pans**, **panneaux des équipes**, **tour de contrôle**, **muret de stands avec écrans**, **équipements** [DOC : équipes animées]. |
| **Signalisation** | **Panneaux de distance de freinage** (150, 100, 50 m), **panneaux de virage**, **mâts de drapeaux**, **postes de commissaires avec drapeaux animés**, **portique de départ**, **ligne d'arrivée** peinte. |
| **Éclairage** | Poteaux de projecteurs (ovales de nuit), **lampadaires** (villes), **balises** (tunnel). **Sondes de lumière** précalculées. |
| **Caméras** | **8 à 12 postes fixes** par circuit pour la **régie télé** (épingle, pont, sortie de tunnel, sortie des stands…). Voir `07-interface-son-camera.md` §3. |
| **Relief** | Sol en **relief doux** [DOC] avec raccords en pente de la piste ; **horizon** en couches. |

## 2. Les décors (10 familles [DOC : décors de l'éditeur])

Chaque famille a **une palette**, **un jeu de matières**, **une végétation**, **des bâtiments**, **un horizon**, **une ambiance sonore**.

| Famille | Palette | Matières | Végétation et objets | Horizon | Ambiance sonore |
|---|---|---|---|---|---|
| **Campagne** | Verts, jaunes de blé, ciel clair | Herbe haute, champs labourés | Haies, peupliers, granges, bottes de foin | Collines douces, clochers | Cigales, vent, tracteur lointain |
| **Collines** | Verts profonds, ocre | Pelouse, rocailles | Chênes, murets de pierre, vignes | Collines en 3 plans | Oiseaux, vent |
| **Bord de mer** | Bleus, sable, blancs | Sable, galets, herbe salée | Palmiers, cabanes, parasols, bateaux | Mer et horizon plat, falaises | Vagues, mouettes |
| **Montagne** | Gris, blancs, verts sombres | Roche, éboulis, neige | Épicéas, rochers, glaciers | Sommets enneigés | Vent, cloches de vaches |
| **Désert** | Ocres, rouges, ciel pâle | Sable, roche cuite | Cactus, mesas, poteaux | Mesas en silhouettes | Vent, silence |
| **Forêt** | Verts sombres, bruns | Mousse, fougères, feuilles | Grands arbres, souches, brume | Futaie dense | Oiseaux, branches |
| **Neige** | Blancs, bleus froids | Neige tassée, glace | Sapins enneigés, lampadaires | Pics blancs | Vent froid, crissement |
| **Ville** | Gris, néons, ciel urbain | Asphalte, trottoirs, béton | Immeubles, vitrines, panneaux, feux | Horizon d'immeubles | Sirènes lointaines, foule |
| **Port** | Bleus, rouille, jaune | Quai, béton, tôle | Conteneurs, grues, bateaux, entrepôts | Cargos à quai | Sirènes de bateaux, grues |
| **Parc de karting** | Verts, couleurs vives | Gravillons, pneus peints | Haies, fanions, tentes, camions de transport | Murs et arbres | Moteurs, annonceur |

**Éditeur de circuits** [DOC] : les circuits dessinés par le joueur **bénéficient de la même qualité**, car les éléments (tribunes, panneaux, arbres, bordures) sont **placés automatiquement** selon le décor choisi. Avertissement : pas de **sondes de lumière** précalculées pour eux (calcul trop long) ; ils utilisent une **lumière d'environnement générale**.

## 3. Les circuits un par un

Colonnes : **Famille** · **Ambiance de référence** · **Ce que je veux y voir** (la signature). « [DOC] » = élément cité par la doc.

### 3.1 Ovales courts

| Circuit | Famille | Ambiance | Je veux |
|---|---|---|---|
| **Short track** | Campagne | Soir | Petit ovale d'asphalte, **tribunes basses près de la piste**, **projecteurs sur poteaux**, **murs de béton peints**, **voie des stands à droite**, pelouse intérieure avec tentes d'équipes. |
| **Ovale sous projecteurs** [DOC] | Campagne | Nuit | **Quatre tours de projecteurs**, **flaques de lumière** nettes sur la piste, **insectes** autour des lampes, **buée** de pneus, tribunes éclairées par-dessous. |
| **Vieux béton** [DOC : bosselé] | Campagne | Nuit | **Béton fissuré avec joints visibles**, **rustines d'asphalte**, **voitures qui sautent aux bosses**, murs bas, tribunes sombres. Siège de la finale « Championnat des Ovales Courts » [DOC]. |
| **Cuvette de Granit** [DOC : incliné à 30°] | Montagne | Après-midi | **Parois de granit** autour, **tribunes en gradins** sur la pente, **dévers saisissant** (la caméra s'incline), **murs hauts**. |
| **Quadrilatère** [DOC] | Campagne | Jour | **Ovale rectangulaire** à virages carrés, **bande de briques** sur la ligne [DOC], entrepôts bas, **grandes lignes droites**. |
| **Trombone** [DOC : 1,1 km] | Parc | Soir | **Forme de trombone** lisible depuis le haut, **grande roue** et **fête foraine** à l'intérieur. |

### 3.2 Ovales moyens et grands

| Circuit | Famille | Ambiance | Je veux |
|---|---|---|---|
| **Ovale moyen** (+ variante à chicane) | Campagne | Jour | **Tribunes continues** sur la ligne droite, **mur absorbant** intérieur, **tour de chronométrage**. La chicane de la variante est faite de **blocs de béton** et **pneus**. |
| **Tri-ovale** | Campagne | Jour | **Trois virages d'inclinaisons différentes**, **tribunes en triangle**, **grande enseigne** de sponsor. |
| **Superspeedway** | Campagne | Fin d'après-midi dorée | **Très hautes tribunes** (3 étages), **mur d'enceinte** continu, **drapeaux géants**, **virages très relevés**, **voie de dégagement** dans l'herbe. |
| **Super-ovale géant** | Campagne | Nuit | **Tribunes immenses**, **couronne de projecteurs**, **feux d'artifice** au damier, **écrans géants**. Finale de la voie Ovale. |
| **Roval** (+ intérieur) [DOC] | Campagne | Jour | **Ovale + circuit intérieur**, **chicanes de béton**, **raccord asphalte / béton** visible. |

### 3.3 Terre

| Circuit | Famille | Ambiance | Je veux |
|---|---|---|---|
| **Terre battue** | Campagne | Soir | **Argile brune compactée** avec **ornières** qui se creusent, **arroseuse** entre les séances, **nuages de poussière** dorés au soleil bas. |
| **Terre longue** | Campagne | Après-midi | Plus grand, **ligne droite de fond** avec **poussière qui monte**, **bottes de foin** en protection, tribunes en bois. |
| **Terre Rouge** | Désert | Jour | **Argile rouge**, **poussière rouge**, granges, ciel pâle. |
| **Moissons** | Campagne | Fin d'après-midi dorée | **Ovale entouré de blé** mûr, **moissonneuses-batteuses** au loin, **balles de paille** en protection, lumière chaude. |

### 3.4 Circuits routiers et grands tracés

| Circuit | Famille | Ambiance | Je veux |
|---|---|---|---|
| **Circuit routier** (+ court, + long) | Collines | Jour | **Installation complète** : portique, stands, tribunes, **cinq postes de commissaires**, **bacs à gravier**, **bandes de bordures**, **panneaux de distance**. |
| **Vallon** [DOC : collines] | Collines | Matin | **Montées et descentes douces**, **vallée visible depuis les crêtes**, **vignes**, **brume du matin**. |
| **Saut-de-Mouton** [DOC : pont] | Collines | Jour | **Pont à tablier de 8 m** [DOC], **culées en pierre**, **garde-corps**, **voiture qui passe dessous** puis dessus, **ombre du tablier**. |
| **Circuit en 8** [DOC] | Campagne | Jour | **Croisement au même niveau** [DOC], **signalisation de croisement**, **feux de priorité**. |
| **Corniche** [DOC : bord de mer] | Bord de mer | Fin d'après-midi dorée | **Falaises**, **mer scintillante**, **rails**, **soleil en contre-jour** dans la ligne droite, **embruns** sur les virages côté mer. |
| **Port-Azur** [DOC : casino, épingle, tunnel] | Port / Ville | Soir, nuit pour la finale | **Colline avec casino**, **épingle serrée**, **tunnel sur le front de mer** (**adaptation de l'œil**), **yachts au quai**, **reflets sur l'eau**. Finale de la voie Vitesse. |
| **Col des Aiguilles** [DOC : 35 m de dénivelé] | Montagne | Matin | **Épingles**, **parapets de pierre**, **sommets enneigés**, **brume en vallée**, **ciel profond**. |
| **Mont-Belvédère** [DOC : 46 m] | Montagne | Jour | **Montée raide**, **sommet sinueux avec panorama**, **longue descente** à travers les épicéas. |
| **Boucle Sauvage** [DOC : 5,2 km] | Forêt | Jour | **Forêt dense**, **crêtes où l'on décolle** [DOC], **virage relevé**, **campings de spectateurs** [DOC] avec tentes et feux. Endurance. |
| **Circuit des Peupliers** [DOC : 6 km] | Campagne | Soir, nuit pour l'endurance | **Longues lignes droites bordées de peupliers**, **chicanes**, **passerelle**, **grande roue** [DOC], **champs**. Finale de l'endurance. |
| **Forêt des Brumes** [DOC] | Forêt | Matin | **Route étroite sous les arbres**, **brume basse**, **rayons de lumière** entre les troncs. |
| **Viaduc des Gorges** [DOC : 2 tunnels, viaduc] | Montagne | Jour | **Deux tunnels sombres** (**adaptation de l'œil**, **éclairage orange**), **viaduc au-dessus d'une rivière** avec **vue sur la gorge**, parapets. |
| **Mirage** [DOC : désert] | Désert | Plein soleil | **Mesas**, **très longue ligne droite** avec **brume de chaleur** [Hyper Max], **panneaux de brise**. |

### 3.5 Urbains

| Circuit | Famille | Ambiance | Je veux |
|---|---|---|---|
| **Ville de nuit** [DOC] | Ville | Nuit | **Murs de béton entre les immeubles**, **néons**, **enseignes qui se reflètent sur le mouillé**, **lampadaires**, **passages piétons peints**. |
| **Quartier des Halles** [DOC] | Ville | Jour | **Rues de centre-ville**, **vitrines**, **terrasses**, **marché couvert**, **chicane de plots**, **balcons avec spectateurs**. |
| **Docks du Levant** [DOC] | Port | Soir | **Conteneurs empilés**, **portiques**, **navires à quai**, **entrepôts**, **grue qui bouge**. |

### 3.6 Glace

| Circuit | Famille | Ambiance | Je veux |
|---|---|---|---|
| **Lac Gelé** [DOC : glace, neige qui tombe] | Neige | Matin | **Surface de glace brillante**, **neige qui tombe**, **sapins**, **buée du souffle**, **traces de pneus cloutés**. |

### 3.7 Kartodromes (acte 1 de l'histoire : ici, la qualité compte le plus)

| Circuit | Famille | Ambiance | Je veux |
|---|---|---|---|
| **Kart Arena** | Parc de karting | Jour | Kartodrome de club : **murs de pneus peints**, **fanions**, **tente de départ**, **tableau d'affichage**. **[À CONFIRMER]** l'état actuel. |
| **Kartodrome des Tilleuls** [DOC] | Parc de karting | Matin, brume | **Tilleuls** autour, **club-house** en bois, **camions de transport**, **parents sur une rambarde**, **rangée de karts de location**. Lieu du prologue. |
| **Kartodrome des Vignes** [DOC : 933 m] | Collines | Après-midi | **Rangs de vigne**, **collines**, **bosses et épingles** [DOC], **tonneaux en décor**, **tente de départ**. |
| **Kart-Plage des Mouettes** [DOC : 902 m] | Bord de mer | Jour | **Plage de sable**, **cabines**, **vent** [DOC], **épingle de 9 m** [DOC] à la fin de la grande ligne droite, **mouettes**. |
| **Karting des Docks** [DOC : 1 073 m, nuit] | Port | Nuit | **Angles droits entre conteneurs**, **lumière orange** de poteaux, **grue au fond**, **flaques**. |
| **Circuit International de Valmont** [DOC : 1 184 m] | Parc de karting | Jour | **Grand tracé** : **tribunes**, **portique**, **tour de chronométrage**, **écrans**, **zone de remise des prix** pour le gala. |
| **Kart sur glace du Lac Blanc** [DOC : 1 032 m] | Neige | Matin | **Lac gelé**, **neige**, **pneus empilés peints**, **chalet**, **brouillard léger**. |

### 3.8 Rallycross

| Circuit | Famille | Ambiance | Je veux |
|---|---|---|---|
| **Carrière de Roche-Grise** [DOC] | Désert / montagne | Jour | **Carrière**, **terre + asphalte**, **saut** [DOC], **tour joker** [DOC], **parois de calcaire**. |
| **Pins** [DOC] | Forêt | Après-midi | **Pinède**, **sol sablonneux**, **tribunes en bois**, **tour joker** [DOC]. |
| **Val d'Ombre** [DOC] | Forêt | Soir | **Vallon ombragé**, **mousse**, **tour joker** [DOC], **brume**. |

### 3.9 Arènes et spéciaux

| Circuit | Famille | Ambiance | Je veux |
|---|---|---|---|
| **Arène du Môle** [DOC : drift de nuit] | Port | Nuit | **Môle de béton**, **lumières colorées**, **fumée** qui flotte, **spectateurs en gradins**, **panneaux de notation**. |
| **Arène de la Ferraille** [DOC : derby, casse] | Ville industrielle | Jour | **Piles de carcasses**, **grue magnétique**, **rouille**, **tôle ondulée**, **grillages**. |
| **Stade des Titans** [DOC : camions monstres, deux sauts] | Stade | Soir | **Gradins pleins**, **rampes de saut** aux deux extrémités, **projecteurs**, **feux d'artifice**, **voitures écrasées** en décor. |
| **Arène de derby** / **Derby sur terre** / **Pelouse** [DOC] | Stade, terre, herbe | Jour | Arène ovale avec **murs de béton**, **sol de terre battue** ou **pelouse** qui se retourne ; **tondeuses** : **herbe tondue en bandes**. |

## 4. Stands (à adapter à chaque catégorie [DOC])

| Élément | Je veux |
|---|---|
| **Garages** | Portes ouvertes avec **voitures sur chandelles**, **outils**, **pneus empilés**, **établi**, **écrans** [DOC]. |
| **Voie des stands** | **Limite de vitesse** peinte, **ligne de sortie** colorée, **feux de sortie** (rouge / vert), **panneaux de pit**. |
| **Équipe** [DOC] | Combinaisons aux couleurs de l'écurie ; **ravitailleur**, **changeurs de roues**, **chef d'équipe avec panneau**. |
| **Éclairage** | Néons dans les garages, **rampes de lumière** la nuit. |
| **Ambiance** | Pistolets pneumatiques, radios, moteurs au ralenti. |

## 5. Ponts et tunnels

| Élément | Je veux |
|---|---|
| **Ponts** [DOC : Saut-de-Mouton] | Tablier avec **joints**, **garde-corps**, **ombre portée** nette, **voie du dessous** dégagée. |
| **Tunnels** | **Voûtes** avec **rangées de lampes**, **joint d'extrémité**, **réverbération sonore**, **adaptation de l'œil**, **brume de gaz** (rayons de lumière). |
| **Viaduc** | **Piles de pierre**, **rivière visible** en dessous. |

## 6. Ce que je ne change pas

- **Tracés** (sauf nécessité d'une fiche de réalité).
- **Noms** des lieux.
- **Temps de référence** calés par l'IA [DOC] : ils sont recalculés après le moteur v2, mais le tracé reste le même.
- **Règles de chaque circuit** (stands, protections, départs) [DOC].

## 7. Ordre d'habillage

| Lot | Circuits |
|---|---|
| 5 | **7 kartodromes** (acte 1) |
| 8 | **Ovales courts** (Short track, Ovale sous projecteurs, Vieux béton, Cuvette de Granit, Quadrilatère, Trombone), **ovales moyens et grands**, roval |
| 9 | **Circuits routiers** (Vallon, Saut-de-Mouton, Corniche, Port-Azur, Col des Aiguilles, Mont-Belvédère, Mirage, Viaduc des Gorges), **urbains**, **Lac Gelé** |
| 10 | **Terre** (Terre battue, Terre longue, Terre Rouge, Moissons) |
| 11 | **Boucle Sauvage**, **Circuit des Peupliers**, **Forêt des Brumes**, circuits d'endurance |
| 12 | **Rallycross**, **arènes**, circuits restants |

Chaque circuit passe : **banc de captures** (`04-graphismes.md` §8), **grille de qualité**, **budgets**, **tours d'IA** (temps de référence conservés à ±3 %), **protections** (216 chocs sans traversée [DOC]) et **stands** (75 combinaisons [DOC]).

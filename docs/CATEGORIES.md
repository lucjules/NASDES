# Réalisme par catégorie (lot 2 de la refonte)

Les règlements, les week-ends et les voitures avaient déjà été vérifiés (`docs/refonte/R14.md`). Ce lot corrige ce qui restait commun
à toutes les catégories alors que les vraies séries diffèrent. La conduite ne change pas, sauf l'effet du choix de gomme là où il disparaît.

| Sujet | Avant | Maintenant |
|---|---|---|
| Gommes | Tendres, moyennes et dures partout, même en karting et en tondeuse. La Formule régionale annonçait « une seule gomme » mais en proposait trois | Choix en Grand Prix, Hypercars et Monoplaces à l'américaine. Ailleurs : slicks (l'ancienne « moyenne ») ou pluie |
| Pluie | Averse possible sur ovale et sur terre | Jamais dans les séries américaines sur ces circuits, en carrière comme avec « Variable ». Le réglage « Pluie » de la course rapide reste possible |
| Radio | Ingénieur et observateur partout | Aucune en karting, derby, tondeuses, camions monstres. Direction de course seulement en sprint cars et midgets. La page Radio de l'écran multifonction disparaît dans ces séries |
| Secteurs | S1, S2, S3 partout sauf derby et drift | Cachés aussi sur les petits ovales, la terre, les tondeuses et les camions monstres |
| Classement en course | Colonne des gommes partout | Seulement si la série s'arrête aux stands, ou s'il y a deux types de pneus en piste |
| Usure des pneus | Toujours affichée | En derby, tondeuses et camions monstres : seulement au-dessus de 45 % |
| Aide au clavier | « E stands » partout | « E réparer » dans les séries sans arrêt prévu |
| Départ au drapeau | Le message parlait de feux | Il parle du drapeau |
| Noms des épreuves (carrière) | Le même nom pour toutes : « Grand Circuit Endurance » en Grand Prix, « Grand Prix du Saut-de-Mouton » en stock-car | Grand Prix, E-Prix, 6 Heures, Trophée GT, Coupe ou Drift du lieu ; « Saut-de-Mouton 250 » en stock-car |
| Circuit par défaut | Derby sur un circuit en 8, camions monstres sur un grand ovale, drift sur un circuit de vitesse | Arène de la Ferraille, Stade des Titans, Arène du Môle |

## Où c'est dans le code

- `Tyres` et `TYRE_CHOICE` : `js/04b-phys.js`.
- `RADIO_NONE`, `RADIO_ONEWAY`, `NO_SECTORS`, `NO_STOPS`, `dryOnly` : `js/05c-bodies.js`.
- `EVENT_PLACE`, `EVENT_FORM`, `eventVenue` : `js/13e-catcareer.js`. Une nouvelle manche routière doit y recevoir son lieu.
- Circuit par défaut : fin de `js/05r-circuits7.js`.

Banc : `node tools/harness/categories.js`.

## Écarts gardés

- Les monoplaces à l'américaine gardent trois gommes sur ovale ; la vraie série n'y a souvent qu'une gomme.
- La vraie série de stock-cars roule parfois sur piste humide sur les petits ovales ; le jeu y reste au sec.
- La durée de base d'un arrêt est la même partout ; le ravitaillement et les relais l'allongent déjà selon la série.

# Deux nouvelles catégories (lot 5 de la refonte)

## Pourquoi ces deux-là

Le jeu avait 22 catégories : beaucoup d'ovales, de monoplaces et de sport-prototypes. Il manquait :

- **des voitures de tous les jours sur circuit routier** : rien entre le karting et le GT ;
- **du lourd et du lent qui reste une vraie course** : les camions du jeu sont des pick-up d'ovale, les camions monstres un spectacle.

| | Voitures de tourisme (`tour`) | Poids lourds (`heavy`) |
|---|---|---|
| Voiture | 350 ch, 1 265 kg, 250 km/h | 1 200 ch, 5 300 kg, bridée à 160 km/h |
| 0 à 100 km/h, arrêt depuis 100 | 4,9 s, 33 m | 5,5 s, 46 m |
| Départ | arrêté, aux feux | lancé |
| Week-end | essais, Q1-Q2-Q3, sprint, course | essais, Q1-Q2-Q3, sprint, course |
| Grille du sprint | dix premiers à l'envers | huit premiers à l'envers |
| Points de la course | 25-20-16-13-11-10-9… | 20-15-12-10-8-6-4-3-2-1 |
| Points du sprint | les mêmes | 10-9-8-7-6-5-4-3-2-1 |
| Gommes, stands | un slick ou pluie, pas d'arrêt prévu | un slick ou pluie, pas d'arrêt prévu |
| Son | quatre cylindres turbo, boîte qui chante | gros diesel grave, sifflement du turbo |
| À l'écran | flammes au lever de pied | fumée noire à l'accélération, vapeur des freins au freinage, jamais de flammes |
| Circuits | 16 circuits routiers et urbains | 10 circuits larges |
| Carrière | 10 manches, finale aux Remparts ; mène au GT | 8 manches, finale à l'aérodrome de Clairvent |

Chiffres du mode Réaliste ; en Facile, tout pardonne davantage, comme pour les autres catégories.

Sources : règlement sportif 2025 du championnat d'Europe de courses de camions (FIA), articles publics sur les tracteurs de course (freins refroidis à l'eau, 13 litres, limiteur), [voitures TCR](https://en.wikipedia.org/wiki/TCR_Touring_Car). Aucune marque ni aucun vrai circuit dans le jeu.

## Où c'est dans le code

`js/15zwb-route.js` crée les deux catégories. Chaque autre système a sa ligne dans sa propre table :

- carrosseries et modèles : `js/05u-fermees.js` (`tour`), `js/05s-modeles.js` (`heavy`) ; taille, moteur, feux : `js/05-car.js`, `js/06b-night.js` ;
- fiche réelle : `js/05m-reel.js` ; sons : `js/14c-moteurs.js` ; fumée et vapeur : `diesel` dans `js/06-fx.js` ;
- week-end et points : `js/15zze-weekend.js` ; développement : `js/13i-dev.js`, `js/13k-intersaison.js` ; concepts : `js/13j-concepts.js`.

Règle : une nouvelle catégorie s'ajoute **à la fin** de `DISCIPLINES`, car le choix du joueur est sauvegardé par numéro.

Limite : les circuits n'ont pas encore de ligne pour ces deux catégories dans la base en ligne. Les records y restent sur l'appareil.

# Formule Espoirs : la marche avant le Grand Prix

Avant, dans la filière des monoplaces, la voiture électrique menait au Grand Prix. En vrai, on y arrive par une formule de promotion.

## La catégorie (`fesp`)

| | Formule régionale | **Formule Espoirs** | Grand Prix |
|---|---|---|---|
| Voiture | 270 ch, 690 kg | **620 ch, 795 kg, V6 turbo** | 1 000 ch, 850 kg |
| Pointe | 255 km/h | **335 km/h** | 345 km/h |
| 0 à 100 km/h | 3,6 s | **2,9 s** | 2,6 s |
| Aileron mobile, batterie | non, non | **oui, non** | oui, oui |
| Gommes | une | **trois au choix, deux obligatoires** | trois au choix, deux obligatoires |
| Réservoir | 45 L | **125 L, sans ravitaillement** | 145 L, sans ravitaillement |
| Salaire et prime de victoire de départ | 900 et 1 500 | **8 000 et 12 000** | 60 000 et 50 000 |
| Fans au plus | 40 000 | **100 000** | 250 000 |

- **Week-end** : une séance de qualifications, un sprint (dix premiers à l'envers, points 10-8-6-5-4-3-2-1), puis la grande course (points 25-18-15…).
- **Arrêt** : deux gommes à utiliser dans la grande course, donc un arrêt. Jamais dans un sprint : c'était aussi demandé dans celui du Grand Prix, c'est corrigé.
- **Circuits** : 16 circuits routiers et urbains ; 10 manches, finale au Parc Royal.
- **S'ouvre** avec un podium en Formule régionale. Celui qui avait déjà le Grand Prix l'a aussi.

## Les filières

- **Monoplaces** : karting, Formule régionale, Formule Espoirs, Grand Prix.
- **Électrique** : karting, Formule régionale, Formule électrique. C'est un but en soi. Une bonne saison peut amener une offre en Formule Espoirs ou en Monoplaces.
- Le Grand Prix s'ouvre avec un titre national en Formule Espoirs ou en Monoplaces ; la Formule électrique, avec un podium en Formule régionale ou en Monoplaces.

**Carrières déjà commencées** : une carrière électrique d'avant garde sa route vers le Grand Prix. Rien n'est ajouté à la sauvegarde : ces carrières portent la filière `mono`,
les nouvelles portent `elec` (`ladderOf`, `js/13g-pilote.js`). Son argent, ses fans, sa saison et son contrat ne changent pas. Banc : `tools/harness/pilote.js`, partie C.

Le récit de la voie Vitesse (`js/15zv-voie-vitesse.js`) suit la même route : Formule régionale, Formule Espoirs (saison `b2s`), Grand Prix. La saison électrique (`b2a`) reste
écrite pour qui choisit l'électrique et pour les récits qui y étaient déjà. Le jeu prend toujours le chapitre de la catégorie courue ; aucune sauvegarde n'est modifiée.

## Où c'est dans le code

`js/15zwc-espoirs.js` crée la catégorie ; la carrosserie (`fs`) est dans `js/05u-monoplaces.js`, le son dans `js/14c-moteurs.js`, la règle des deux gommes dans `Tyres.two` (`js/04b-phys.js`).
Comme pour les deux catégories précédentes, les records restent sur l'appareil : la base en ligne n'a pas de ligne pour elle.

Sources : fiche publique de la voiture de promotion de 2024 (V6 turbo de 3,4 L, 620 ch, 5,28 m, 795 kg avec pilote) et règlement sportif de la série.

## Correspondance catégorie → discipline

Une catégorie (carrière, voitures) roule sur une discipline (règles, circuits, physique) ; les deux listes comptent 25 entrées mais ne se correspondent pas toujours nom pour nom. Les cas où l'identifiant diffère, d'après `js/13d-cats.js` :

| Catégorie | Discipline |
|---|---|
| `mod` (Modifieds) | `dirt` |
| `endu` (Endurance) | `proto` |

Les autres catégories portent l'identifiant de leur discipline. Catégories ajoutées après la liste initiale : notamment `freg`, `fesp`, `tour`, `heavy` (voir `js/13d-cats.js` et les fichiers qui les inscrivent).

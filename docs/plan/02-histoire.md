# 02 · Le mode Histoire

> Base : README (histoire actuelle en 8 chapitres et rival Téo Brandt ; licences C/B/A ; offres d'écuries ; mercato ; relève ; Hall of Fame ; réseau social et conférences de presse ; 7 kartodromes d'après `AUDIT_3.md`). Les noms de personnages sont **provisoires** et inventés. Tout texte est écrit **sans accord de genre** (D10).

## 1. Intention et ton

- **Un sport avant un drame.** Pas de super-héros, pas de conspiration. Les enjeux sont réels et petits : un budget qui manque, un kart mal réglé, une aspiration rendue, un casque emprunté.
- **Sobre, précis, avec de l'humour sec.** Les phrases sont courtes. Les personnages parlent comme des gens de paddock.
- **Le jeu raconte par les courses.** Les scènes durent quelques cartes. Les moments forts se jouent.
- **Rien de définitif** (D5) : un objectif raté change la route, pas la possibilité de continuer.
- **La question « ovale ou vitesse »** n'est pas un test de personnalité : c'est le premier vrai choix de vie du pilote.

## 2. Le monde

Une région fictive, des lieux déjà dans le jeu :

| Lieu | Rôle dans l'histoire |
|---|---|
| **Kartodrome des Tilleuls** | Là où tout commence. Club d'Odile Marchal, premiers amis. (L'histoire actuelle commence à Kart Arena, `kart1` : le prologue peut garder ce lieu, voir `09-carte-du-code.md` §B.) |
| **Valmont** | La ville du grand kartodrome international : la finale nationale. |
| **Les Vignes, la Plage des Mouettes, les Docks** | Les manches régionales, à l'aube, au vent, de nuit. |
| **Lac Blanc** | La coupe d'hiver sur glace. |
| **Vieux béton, Cuvette de Granit, Quadrilatère** | Les ovales courts de la voie Ovale. |
| **Terre Rouge, Moissons** | La saison de terre. |
| **Vallon, Corniche, Port-Azur, Col des Aiguilles, Mirage** | Les routes de la voie Vitesse. |
| **Circuit des Peupliers, Boucle Sauvage** | L'endurance. |
| **Super-ovale géant** | La finale de la voie Ovale. |

Les marques, équipes, sponsors et médias sont **inventés** (D8, D14).

## 3. Les personnages

| Personnage | Rôle | Voix | Arc |
|---|---|---|---|
| **Le pilote** | Toi. Aucun genre imposé. | Peu de lignes ; les choix parlent. | Apprendre, choisir, tenir. |
| **Téo Brandt** | Rival, **déjà dans le jeu** (chapitres 2 à 8 actuels). **Fils du concessionnaire** : voiture neuve, camion-atelier, trois mécaniciens. Technique impeccable, fragile sous la pression. | Vif, sûr de lui, jamais méchant. | De la rivalité au respect. Prend **l'autre voie** que toi. |
| **Odile Marchal** | **Déjà dans le jeu** (chapitre 1 de l'histoire actuelle, `js/15w-modes3.js`) : femme en bleu de travail qui chronomètre les karts de location ; ancienne préparatrice de voitures de course. Premier mentor. | Bourrue, drôle, directe. | Reste le point d'attache. Pose la question de l'embranchement. |
| **Marcel Aubry** | Ancien champion de short track, mécanicien. Représente l'ovale. | Lent, chaleureux, anecdotes. | Te prend dans son garage si tu choisis l'ovale. |
| **Inès Rocher** | Ingénieure de monoplaces. Représente la vitesse. | Précise, sèche, bienveillante. | Te prend dans son équipe si tu choisis la vitesse. |
| **Sam** | Ton mécanicien puis ton ingénieur de piste, tout au long. | Calme, ironique. | Voix de la radio de course et des réglages. Reste dans ton écurie à la fin. |
| **Ta famille** | Finance les deux premières saisons. | Quelques lignes. | Le budget qui se réduit puis disparaît quand les sponsors arrivent. |
| **Claire Dumas** | Agent, arrive au début de l'acte 2. | Rapide, chiffres. | Négocie tes offres. |
| **Lou Mercier** | Journaliste. | Curieuse, insistante. | Pose les questions des conférences de presse. |

**Portraits.** Générés par le code (visage stylisé, coiffure, couleur de peau, casque). Le pilote porte **ta livrée**. Un portrait par âge (12, 14, 16, 20+) pour le vieillissement.

## 4. Chronologie

| Âge | Phase | Contenu |
|---|---|---|
| 12 | **Prologue** | Journée de kart de location aux Tilleuls. Tutoriel. |
| 12 | **S1 · Coupe du club** | Licence C. |
| 13 | **S2 · Championnat régional** | Licence B. Premier sponsor. |
| 14 | **S3 · Championnat national** | Licence A. L'embranchement. |
| 15–17 | **Acte 2, première marche** | Legends *ou* Formule régionale. |
| 17–21 | **Acte 2, suite** | Late models, terre, camions *ou* Formule électrique, GT. |
| 21–28 | **Acte 3** | Stock-car *ou* Grand Prix *ou* endurance. Titre. |
| 28+ | **Épilogue** | Écurie, relève, Hall of Fame. Le pilote vieillit et sa forme baisse après 32 ans [DOC]. |

## 5. Acte 1 · Karting

### Prologue · « Samedi, neuf heures quarante »

**Lieu** : Kartodrome des Tilleuls, brume du matin. **Kart de location** (identique pour tous).

| # | Scène | Contenu |
|---|---|---|
| 1 | Carte | *« Samedi, neuf heures quarante. Les grilles des Tilleuls s'ouvrent. Tu as douze ans, un casque trop grand et l'impression que tout le monde te regarde. »* |
| 2 | Dialogue (Odile) | *« Mentonnière serrée. Le kart ne fait pas de miracles : il fait ce que tu lui demandes. Tu me fais trois tours, sans te presser. »* |
| 3 | **Jeu** | Trois tours d'apprentissage : gaz, frein, direction, trajectoire. Les 5 étapes du tutoriel actuel sont **dedans**, sans fenêtre de texte : des consignes courtes d'Odile à la radio. |
| 4 | Dialogue (Téo) | *« T'inquiète, on tourne tous en rond au début. Moi, j'ai commencé à six ans. »* |
| 5 | **Choix** | A. *« Moi, j'ai l'intention de gagner. »* (Téo : +1 rivalité) B. *« On verra ça sur la piste. »* (Téo : +1 respect) C. *« Six ans ? Tu devais pas toucher les pédales. »* (humour : Téo +1 rivalité, Odile +1) |
| 6 | **Jeu** | Mini-course de 5 tours contre 6 karts : Téo gagne, quoi que tu fasses (script d'IA). Tu termines 2e à 4e. |
| 7 | Carte | Odile : *« Il y a un championnat de club cet hiver. Ça coûte vingt euros la manche. Demande à tes parents. »* |

**Pourquoi un script ?** Pour que Téo existe comme rival dès la première minute. Le joueur peut le battre dans le prologue, mais le jeu **lui donne une raison de revenir** (un tour rapide de Téo en dernier tour).

### S1 · Coupe du club (âge 12)

| Élément | Je veux |
|---|---|
| **Calendrier** (6 manches) | 1 Tilleuls · 2 Kart Arena · 3 Tilleuls · 4 Vignes · 5 Kart Arena · 6 Plage des Mouettes (finale « Grand Prix du Club »). |
| **Plateau** | 12 karts, tous identiques (kart de club). |
| **Distance** | 25 % de la course réelle (≈ 3 minutes). |
| **Équipe** | Aucune. Tu gères ton kart avec Sam. |
| **École de pilotage** | Trois leçons avant la manche 1 (freinage, trajectoire, départ). Elles donnent la **licence C**. |
| **Argent** | Famille. Pas de dépense compliquée : inscription et pneus. |
| **Objectif d'étape** | Top 5 au championnat **et** battre Téo au moins 2 fois. |
| **Épreuve annexe** (toutes les 3 manches) | Contre-la-montre aux Tilleuls ; départ ; grille inversée. |

**Scènes**
- **Avant M1** : Sam te montre comment lire le chronomètre. *Choix* : demander conseil à Odile ou à Sam (aide : +petit bonus de réglages, ou +petit bonus de départ).
- **Après M3** : Téo t'invite à dîner chez lui. *Choix* : accepter (relations +1) ou refuser pour t'entraîner (+1 forme).
- **Avant la finale** : ta famille hésite à payer la dernière manche. *Choix* : t'engager à payer en lavant les karts (gain : pas d'effet immédiat, scène plus tard) ou demander un prêt à Odile (mentor +1, dette de 0).

### S2 · Championnat régional (âge 13)

| Élément | Je veux |
|---|---|
| **Calendrier** (8 manches) | 1 Vignes · 2 Plage · 3 Kart Arena · 4 Docks (nuit) · 5 Tilleuls · 6 Vignes · 7 Docks (nuit) · 8 Valmont (finale). |
| **Plateau** | 16 karts. |
| **Distance** | 35 %. |
| **Kart** | De club, avec **réglages** (pression, hauteur de train, pignon). Introduction de l'**usure des pneus**. |
| **Sponsor** | Premier sponsor local (boulangerie, garage, marque inventée). Objectifs par course. |
| **Licence** | **B**, après 3 manches. |
| **Objectif d'étape** | 1 victoire **et** top 3 au championnat. |

**Scène clé : le pacte avec Téo** (avant la finale de Valmont).

> **Téo** — *« Finale de Valmont. Si on se relaie en tête, personne ne nous reprend. Toi devant au premier tour, moi au deuxième. On partage le gain. »*
>
> **Choix**
> - **A.** *« Marché conclu. »* → **Alliance**. Pendant la finale, Téo se comporte en coéquipier (aspiration, pas de défense contre toi) tant que tu ne l'attaques pas avant le dernier tour. Il attendra la pareille en S3.
> - **B.** *« Chacun sa course. »* → Téo : respect +1, rivalité +1. Il court normalement.
> - **C.** *« Je réfléchis. »* → Au feu de départ, il repose la question en radio : **il faut répondre avant le départ** (décompte de 5 secondes).

### S3 · Championnat national (âge 14)

| Élément | Je veux |
|---|---|
| **Calendrier** (10 manches) | 1–2 Valmont · 3 Docks (nuit) · 4 Plage · 5 Vignes · 6 Valmont · 7 Docks (nuit) · 8 Plage · 9 Kart Arena · 10 Valmont (finale). |
| **Plateau** | 20 karts, de vrais rivaux avec noms et styles. |
| **Distance** | 50 %. |
| **Kart** | Plus rapide, plus nerveux. Choix entre **deux motoristes** (agile / puissant). |
| **Licence** | **A**, après 3 manches. |
| **Interlude** | **Coupe d'hiver au Lac Blanc** (3 manches sur glace, pneus cloutés). Facultative. Récompense : trophée « Glace ». |
| **Objectif d'étape** | Titre **ou** 2 victoires + top 3. |
| **Embranchement** | Les deux invitations arrivent à la manche 7. Le gala suit la finale. |

**Scènes**
- **Avant M3 (nuit)** : Sam te montre à lire la piste dans la lumière des projecteurs. Apprentissage de la visibilité (repères de freinage).
- **Après M5** : si **Alliance** en S2, Téo vient demander de l'aide pour une manche : *« Tu me dois bien une aspiration. »* *Choix* : l'aider (lui + la relation, toi : −1 place possible) ou refuser (relation −1, tu gagnes la liberté).
- **Interlude glace** : Odile te prête son vieux casque : *« Il a connu quatre champions et deux murs. »*
- **Avant M10** : Marcel et Inès sont tous deux dans les tribunes. Tu les vois, sans savoir qui ils sont. (Les deux scènes de l'embranchement les présentent.)

### Interludes facultatifs (acte 1)

| Interlude | Quand | Contenu |
|---|---|---|
| **Coupe d'hiver (Lac Blanc)** | Entre S2 et S3, ou pendant S3 | 3 manches sur glace, 8 karts. |
| **Endurance en kart par relais** | Entre S2 et S3 | Équipe de trois, **un seul kart**, changement de pilote aux stands (stands de karting existants). 12 minutes réelles. Les coéquipiers sont des IA. Objectif : finir dans le top 3. |
| **Coupe de nuit des Docks** | Pendant S3 | Une course unique de nuit. |

## 6. L'embranchement

### 6.1 Le moment

Fin de S3, entre la manche 7 et le gala. Le jeu a observé le pilote pendant trois saisons.

### 6.2 Les deux invitations (le jeu parle sans demander)

**Message d'Inès Rocher** *(messagerie, mercredi)*
> *« Jeudi, essai de monoplace à Vallon. Un pilote, un chrono, un ingénieur. Je ne promets rien. Si tu viens, viens pour apprendre. »*

**Message de Marcel Aubry** *(messagerie, mercredi)*
> *« Vendredi soir, soirée à Vieux béton. Pas de chrono. Du bruit, de la poussière, trente voitures qui se touchent. Viens voir. »*

Le joueur choisit **dans quel ordre** vivre les deux séances, ou n'en vivre qu'une.

### 6.3 La séance de Vallon (voie Vitesse)

| Élément | Je veux |
|---|---|
| **Voiture** | Monoplace d'accès (version du Grand Prix bridée), **seul sur la piste**. |
| **Programme** | 8 tours lancés. Sam explique les réglages d'appui. Inès donne des consignes à la radio : *« Plus tard au freinage. Non, tu fermes trop vite. »* |
| **Objectif** | Un temps de référence **et** une régularité (écart entre tours). Pas de victoire. |
| **Fin** | Inès regarde la télémétrie (carte de gains et pertes, existante) : *« Tu as trouvé trois dixièmes dans l'épingle, seul. C'est rare. Tu veux voir où tu les as perdus ? »* |

### 6.4 La soirée de Vieux béton (voie Ovale)

| Élément | Je veux |
|---|---|
| **Voiture** | Legends d'ovale court, plateau de **16**, de nuit, sous les projecteurs. |
| **Programme** | Une manche de 12 tours. Contacts tolérés, poussette, drapeaux jaunes. Marcel est ton **spotter** (voix : *« Libre à l'intérieur… ne ferme pas la porte… voiture à l'extérieur »*). |
| **Objectif** | Finir. Remonter de la queue. Pas de victoire obligatoire. |
| **Fin** | Marcel, poussière sur les mains : *« Tu as perdu quatre places au premier tour et tu en as rendues cinq. C'est ça, l'ovale : personne ne t'attend. »* |

### 6.5 Ce que le jeu observe (la « tendance »)

Chiffres déjà mesurés par le jeu ou facilement mesurables **[À CONFIRMER]**. Plus le score est haut, plus on penche vers l'ovale (O) ou la vitesse (V).

| Signal | Mesure | Pèse vers |
|---|---|---|
| Dépassements en peloton | Nombre de dépassements réussis dans un groupe de 3 voitures ou plus | O |
| Contacts légers acceptés | Contacts sans pénalité, sans sortie de piste | O |
| Goût du chrono | Part des tours chrono / essais libres lancés quand ils sont facultatifs | V |
| Régularité | Écart-type du temps au tour sur les 3 saisons | V |
| Choix de dialogue | Réponses « combat » ou « précision » dans les scènes | O ou V |
| Manches de nuit choisies | Si le joueur choisit les épreuves annexes de nuit | O |
| Séance jouée en premier | Vallon ou Vieux béton | O ou V (léger) |

**Usage** : la tendance **pondère les offres reçues** à la saison suivante (voir §8), elle ne choisit **jamais** pour le joueur. Elle est **invisible**.

### 6.6 Le gala (la question)

Lieu : salle des fêtes de Valmont, remise des prix. Odile monte sur la scène.

**Version indirecte (par défaut)**
> **Odile** — *« Trois ans que je te regarde tourner. Les gens diront que l'un tourne en rond et que l'autre va vite. Ils ont tort sur les deux. Alors dis-moi seulement : qu'est-ce qui te donne des frissons ? »*
>
> **Carte A** — *« Être à vingt centimètres du pare-chocs de trente voitures, pendant des heures, et me battre roue contre roue. »* **→ Voie Ovale**
>
> **Carte B** — *« Être seul face au chrono, à la limite, dans un virage que personne ne prend aussi vite que moi. »* **→ Voie Vitesse**

**Version directe (ta formulation)**
> **Odile** — *« Question simple. Tu préfères aller en rond… ou aller vite ? »*

**Je recommande la version indirecte** (« pas direct mais clair »), mais les deux textes sont écrits et un réglage de l'**option développeur** permet de choisir. **[À TOI]** : le texte final.

### 6.7 La confirmation

Odile : *« Tu es sûr ? Tu peux changer plus tard. Une équipe d'une autre catégorie te contactera si tu lui plais. Ça te coûtera une saison de rebond, c'est tout. »* **Oui / Je réfléchis.**

Le jeu enregistre **un point de reprise** juste avant ce choix (D5, voir §8.4).

### 6.8 Le réveil de Téo

Dans les trois jours : la messagerie reçoit un message de Téo. **Il a choisi l'autre voie** (si tu choisis O, il choisit V ; si tu choisis V, il choisit O). Il écrit, selon la relation :
- **Rivalité haute** : *« Je prends la vitesse. Tu verras de quel côté on gagne. »*
- **Respect haut** : *« Je pars à l'ovale. On se recroisera, j'espère. »*

## 7. Acte 2 et 3 · Les voies

> Les calendriers ci-dessous utilisent les circuits **cités par la doc** pour chaque discipline. **[À CONFIRMER]** : les calendriers actuels de chaque catégorie. Si un circuit manque, il sera remplacé par un circuit de la même famille (`06-circuits.md`).

### 7.1 Voie Ovale

| # | Étape | Catégorie | Durée | Circuits (exemple) | Équipe | Objectif d'étape | Scène signature |
|---|---|---|---|---|---|---|---|
| A1 | **Ovales courts** | Legends | 1 saison, 10 manches | Short track · Ovale sous projecteurs · Vieux béton · Cuvette de Granit · Trombone | Garage Aubry | Top 3 + finale « Championnat des Ovales Courts » (Vieux béton, nuit, 14 tours) [DOC] | Marcel t'apprend à *« lire la poussière »*. |
| A2 | **Late models** | Late models | 1 à 2 saisons, 10 manches | Ovale moyen · Quadrilatère · Cuvette de Granit · Vieux béton · Tri-ovale | Garage Aubry puis offre d'une écurie régionale | Top 3 + une victoire | Premier sponsor national. |
| A3 | **Saison de terre** *(interlude d'été)* | Au choix : **Modifieds**, **Sprint cars**, **Midgets**, **Super-modifieds** | 6 manches | Terre battue · Terre longue · Terre Rouge · Moissons | Équipe de terre invitée | Gagner une finale A | Format réel : **manches qualificatives, repêchage, finale**. |
| A4 | **Camions** | Camions | 1 à 2 saisons, 12 manches | Ovale moyen · Tri-ovale · Roval · Superspeedway | Écurie de camions | Top 5 + 2 victoires | La première course à 240+ km/h. |
| A5 | **Stock-car** | Stock-car, 3 divisions (Régionale, Nationale, Élite) | 3 saisons, 12–16 manches | Tous les ovales, **roval**, **Super-ovale géant** (finale) | Écurie sous contrat | Montée en Élite, phase finale, **titre** | La **phase finale** (8 pilotes, 1 000 points + 10 par victoire [DOC]). |

**Passerelle** (facultative, si la tendance pèse **V** légèrement mais que le joueur a choisi **O**) : une offre de **monoplace d'ovale (Indy)** arrive après A2. Elle permet de basculer vers la voie Vitesse sans reprendre à zéro (le joueur garde la réputation).

**Finale** : Super-ovale géant, de nuit. 25 voitures. 
- Si **Téo est en voie Vitesse** : course de **retrouvailles** (coupe d'intersaison sur invitation [DOC]) : Téo vient en invité, c'est un duel pour l'honneur.
- Si **Téo a changé de voie** (offre d'ovale) : il est sur la grille.

### 7.2 Voie Vitesse

| # | Étape | Catégorie | Durée | Circuits (exemple) | Équipe | Objectif d'étape | Scène signature |
|---|---|---|---|---|---|---|---|
| B1 | **Formule régionale** | **Monoplace d'accès (à créer)** : version bridée du Grand Prix | 1 saison, 10 manches | Vallon · Circuit routier court · Corniche · Saut-de-Mouton (pont) · Quartier des Halles | Rocher Racing | Top 3 + 1 victoire | Inès explique la **fenêtre de température** des pneus. |
| B2 | **Bifurcation** (offre) | **Formule électrique** *ou* **GT** | — | — | Deux offres au choix | — | Le choix est raconté par Claire (agent). |
| B2a | **Formule électrique** | Formule électrique | 1 à 2 saisons | Ville de nuit · Quartier des Halles · Port-Azur · Docks du Levant | Écurie électrique | Top 3 + « Mode attaque » bien géré | Courses de ville entre les murs. |
| B2b | **GT** → *voir 7.3* | | | | | | |
| B3 | **Grand Prix** | Grand Prix (Régionale, Nationale, Élite) | 3 saisons | Port-Azur · Col des Aiguilles · Mirage · Corniche · Mont-Belvédère · Viaduc des Gorges · Vallon | Écurie de GP | Titre en Élite | **Finale à Port-Azur, de nuit** : les yachts, le tunnel, le casino. |

**Finale** :
- Si **Téo est en voie Ovale** : course de retrouvailles (invitation).
- Si **Téo est en GP** : duel pour le titre, scène radio.

### 7.3 Voie Endurance (bifurcation de la voie Vitesse, construite en dernier)

| # | Étape | Catégorie | Durée | Circuits | Scène signature |
|---|---|---|---|---|---|
| C1 | **GT** | GT | 2 saisons | Vallon · Boucle Sauvage · Corniche · Mont-Belvédère · Mirage | Premier **relais** : tu partages la voiture avec un coéquipier IA. |
| C2 | **Prototypes** | Prototypes | 1 à 2 saisons | Boucle Sauvage · Circuit des Peupliers · Mirage | Première **course de nuit** de plus d'une heure (temps accéléré). |
| C3 | **Hypercars** | Hypercars | 1 saison | Circuit des Peupliers | **Finale d'endurance** : 30 minutes de jeu, cycle jour-nuit accéléré, deux relais. |

## 8. Systèmes

### 8.1 Réputation
- Échelle de 0 à 100. Commence à 10.
- **Monte** : victoire (+3 à +6 selon le niveau), podium (+1 à +2), objectif rempli (+5), titre (+10), bon comportement (pas de pénalité sur 3 courses : +1).
- **Baisse** : abandon sur ta faute (−2), pénalité grave (−3), saison sans résultat (−5).
- **Débloque** les offres : une écurie de rang N ne contacte que si la réputation ≥ seuil N.

### 8.2 Relations
Trois jauges de −3 à +3 : **Téo**, **le mentor courant**, **l'équipe**. Chaque jauge a des effets modestes :
- Téo : alliance ou défiance en course ; scènes de retrouvailles.
- Mentor : un bonus de réglage par saison (conseil).
- Équipe : un petit bonus de moral (réduit les erreurs de pit d'un cran) ou un malus.

### 8.3 Offres
Après chaque saison, le jeu génère **jusqu'à 3 offres** :
1. **Renouvellement** de l'équipe actuelle (toujours disponible).
2. **Marche suivante** (si l'objectif est rempli, la licence suffit, la réputation suffit).
3. **Mouvement latéral** (autre catégorie du même niveau) ou **passerelle** (Indy, Rétro en invitation).

La **qualité de la voiture offerte** (Standard, Agile, Puissante [DOC]) dépend de la réputation et des résultats.

### 8.4 Échec et rebond (D5)
- Si l'objectif n'est pas rempli : **saison de rebond**. Même catégorie, **budget réduit**, **objectif allégé**, un coup de pouce d'un mentor.
- Après **deux rebonds de suite**, le mentor propose une **voie plus modeste** (catégorie inférieure) pour reconstruire. Jamais d'impasse.

### 8.5 Difficulté d'histoire

| | Découverte | Normal | Exigeant |
|---|---|---|---|
| Niveau des adversaires (0–100) | −15 | base | +10 |
| Aides à la conduite | forte, début protégé | légère | aucune |
| Gains | +20 % | base | −10 % |
| Adaptation automatique (±2 %) | active | active | désactivable |
| Objectifs d'étape | assouplis | base | stricts |

**Base du niveau des adversaires** : S1 30, S2 40, S3 55 ; à chaque nouvelle catégorie, le niveau **repart plus bas** puis remonte pendant la saison. Le niveau final de chaque voie est 80. **[À CONFIRMER]** les valeurs avec le pilote simulé au lot 6.

### 8.6 Distance des courses
S1 25 % · S2 35 % · S3 50 % · acte 2 : 50 à 75 % · acte 3 : 100 % (**distance réelle**). Réglage d'option : un joueur qui veut toujours 100 % peut l'imposer dans Réglages.

### 8.7 Argent
Famille (S1, S2), puis sponsors et équipes. Les prix s'échelonnent par catégorie [DOC]. **Pas de faillite** [DOC]. À calibrer avec les données de `AUDIT_6.md` §4.1 (l'argent « coule à flots, et très inégalement »).

### 8.8 Licences
- C, B, A en karting (école de pilotage + résultats).
- À l'entrée de chaque nouvelle catégorie : la licence **A** suffit pour les 3 premières marches ; une **licence de série** (« Super licence ») est requise pour l'Élite en Grand Prix, obtenue par points de saison.

## 9. Épilogue et après

- **Titre** de la voie : scène de remise, 4 cartes, retrouvailles avec Odile, Téo, Marcel / Inès.
- **Choix** : **continuer** (saison suivante, forme physique qui baisse après 32 ans [DOC]), **fonder ton écurie** [DOC], **prendre ta retraite**.
- **Relève** [DOC] : un jeune entre dans ton écurie ; tu joues ses premières saisons en **mode manager** [DOC]. Ou on rejoue l'**embranchement** (bouton « Revivre l'embranchement », voir `01-navigation.md` §2) pour tester l'autre voie.
- **Hall of Fame** [DOC] : fiche de l'histoire (parcours, voie, titres, rivalités).

## 10. Trophées d'histoire (24 nouveaux)

| Trophée | Condition |
|---|---|
| **Premier tour** | Finir le prologue. |
| **Licence C / B / A** | Chacune des trois licences. |
| **Petit prince des Tilleuls** | Gagner la Coupe du club. |
| **Régional** | Gagner le championnat régional. |
| **National** | Gagner le championnat national. |
| **Nuit blanche** | Gagner une manche de nuit. |
| **Glace** | Gagner une manche sur glace. |
| **Relais** | Finir l'endurance en kart sur le podium. |
| **Pacte** | Honorer un pacte avec Téo. |
| **Coup de poignard** | Trahir un pacte (avec humour). |
| **Cœur d'ovale** | Choisir la voie Ovale. |
| **Œil du chrono** | Choisir la voie Vitesse. |
| **Les deux séances** | Faire les deux invitations avant de choisir. |
| **De la poussière** | Gagner une finale A de terre. |
| **Sous les projecteurs** | Gagner le Championnat des Ovales Courts. |
| **Marche franchie** | Monter dans 5 catégories. |
| **Rebond** | Remplir un objectif après une saison de rebond. |
| **Retrouvailles** | Battre Téo en course de retrouvailles. |
| **Phase finale** | Gagner une phase finale en stock-car. |
| **Port-Azur** | Gagner la finale de Grand Prix. |
| **Les vingt-quatre minutes** | Gagner l'endurance finale. |
| **Sans contact** | Finir une saison sans contact grave. |
| **Relève** | Former un successeur. |
| **Hall of Fame** | Entrer au Hall of Fame. |

Ils s'ajoutent aux 68 existants [DOC].

## 11. Durée et volume

| | Estimation |
|---|---|
| **Karting (3 saisons + prologue + interludes)** | 2 à 3 h de jeu |
| **Une voie complète** | 10 à 15 h de jeu |
| **Histoire entière avec endurance et épilogue** | 15 à 22 h |
| **Scènes** | ≈ 120 |
| **Cartes de dialogue** | ≈ 550 |
| **Mots en français** | ≈ 30 000 (60 000 avec l'anglais) |

Ordres de grandeur, à recaler au lot 6.

## 12. Écriture, traduction, contrôle

- **Un fichier de données par acte**, pas de texte dans le code. Un schéma de scène : identifiant, décor, portraits, cartes, choix, effets.
- **Les deux langues écrites ensemble** (la fonction `T()` existe). Le test de couverture signale toute clé manquante en anglais.
- **Charte d'écriture** : tutoiement ; phrases de 15 mots en moyenne ; **aucun accord de genre** pour le pilote ; **aucune marque réelle** ; aucun mot de plus de 3 syllabes sans nécessité ; humour sec.
- **Contrôle automatique** : longueur maximale par carte (pour les petits écrans), absence de noms réels, absence d'accord de genre (liste de motifs), portée des choix (aucun effet qui bloque).
- **Lecture** : le texte défile à vitesse réglable ; l'avancement manuel est possible ; les cartes se **lisent** en moins de 6 secondes.

## 13. Vérification

1. **Pilote simulé** : joue les trois voies de bout en bout, aux trois difficultés, 0 erreur, 0 impasse.
2. **Sauvegarde** : rechargement à chaque scène, chaque course, chaque choix.
3. **Branches** : chaque choix testé dans les deux sens ; arbre de couverture.
4. **Cohérence** : un choix fait en S1 et rappelé en S3 survit au rechargement.
5. **Équilibrage** : la répartition des places sur 20 histoires simulées donne un titre de voie pour un pilote fort, un rebond pour un pilote faible.
6. **Lecture** : toutes les cartes tiennent dans l'écran sur 6 formats.

# 01 · Navigation, écrans et sauvegarde

> Base : README (« L'accueil a trois portes… »), `AUDIT_4.md` §interface, `AUDIT_JOUEUR.md`, `AUDIT_7.md` (433 boutons). **Correction par le code** : l'accueil a en réalité **quatre portes** (Carrières `#tPlay`, Course rapide `#tQuick`, Éditeur `#tEditor`, Réglages `#tSettings` ; `index.html:85-88`) et Course rapide a **8 onglets** (Course, À deux, Contre-la-montre, Défi du jour, Défis de la semaine, Championnat, Histoire, Éditeur ; `js/15i-quick.js:10`, `js/15w-modes3.js:7`, `js/15x-editor.js:291`). La carte du code est dans `09-carte-du-code.md`.

## 1. L'accueil

### Ce que je veux
- **Quatre portes** : **Histoire** (en premier, la plus grande), **Course rapide**, **Éditeur** (déjà présent aujourd'hui, on le garde), **Réglages**.
- **Fond vivant** : un paddock rendu par le moteur du jeu (lumière de fin d'après-midi, voiture du joueur dans **sa livrée**, mécaniciens qui travaillent, drapeaux qui bougent). Il change selon la dernière partie : un kart devant un kartodrome si on est en karting, une monoplace au crépuscule si on est en Grand Prix. Un seul décor est chargé à la fois (budget mémoire).
- **Carte « Continuer »** en haut à droite : *« Histoire · Saison 2 · Manche 4 sur 8 · 3e · Prochain : Docks, de nuit »*. **Entrée** fait ce que la carte annonce.
- **Entrée reprend la dernière partie jouée**, histoire ou saison personnalisée (aujourd'hui : « la dernière carrière »).
- Pastilles discrètes : langue, installation de l'application, mode hors ligne actif.

### Ce qui disparaît
- La porte **Carrières**. Ses écrans ne sont pas supprimés, ils déménagent (§3).

## 2. Histoire : le hub

```
┌────────────────────────────────────────────────────────────┐
│  HISTOIRE                                                  │
│                                                            │
│  ┌────────────────────────────────┐  ┌──────────────────┐  │
│  │  REPRENDRE MON HISTOIRE        │  │  Palmarès        │  │
│  │  Portrait · Âge 13 · Saison 2  │  └──────────────────┘  │
│  │  Championnat régional · 3e     │                        │
│  │  Rival : Téo Brandt (+2)       │  ┌──────────────────┐  │
│  │  [ CONTINUER ]                 │  │  Album           │  │
│  └────────────────────────────────┘  └──────────────────┘  │
│                                                            │
│  [ NOUVELLE HISTOIRE ]        [ SAISON PERSONNALISÉE ]     │
└────────────────────────────────────────────────────────────┘
```

| Élément | Je veux |
|---|---|
| **Reprendre** | Une carte par emplacement (3 au plus). Chaque carte montre : portrait généré, âge, chapitre, saison, classement, argent, réputation, humeur des trois relations (icônes). Actions : **Continuer**, **Revenir au début du chapitre** (point de reprise), **Exporter**, **Supprimer** (double confirmation). |
| **Nouvelle histoire** | Trois étapes. (1) **Ton pilote** : écran existant (nom, nationalité, numéro, casque, combinaison) avec le portrait généré en direct. (2) **Difficulté d'histoire** : Découverte, Normal, Exigeant, avec ce qui change écrit en clair (niveau des IA, aides, gains, longueur des courses). (3) **Confirmation** et choix de l'emplacement. |
| **Saison personnalisée** | Bouton large, texte d'aide : *« Une saison à part, dans la catégorie de ton choix. Elle ne compte pas dans ton histoire. »* (§3) |
| **Palmarès** | Frise chronologique : titres, victoires, rivalités, trophées d'histoire. Chaque entrée ouvre la fiche de la course. |
| **Album** | Photos des podiums, moments marquants (capture automatique au drapeau à damier d'une victoire, au dépassement décisif, à la première course de chaque catégorie). **Plus tard** (lot 15). |
| **Histoire terminée** | Le hub propose **Revivre l'embranchement** (reprise au point de reprise du gala) pour tester l'autre voie, sans écraser la première histoire. |

## 3. Saison personnalisée

```
SAISON PERSONNALISÉE   (ne compte pas dans ton histoire)
├── Mes saisons          liste existante : catégorie, saison, manche, classement
├── Nouvelle saison      écran de création existant
└── Importer / exporter  (déjà dans Réglages › Général : lien direct)
```

### Règles
Voir [`../PLAN_EVOLUTION.md`](../PLAN_EVOLUTION.md) §2.4. Résumé : fonctionnement identique à la carrière actuelle (3 divisions, argent, écurie, manager seul, retraite, Hall of Fame), progression **séparée** de l'histoire, trophées et livrée **communs**, catégories débloquées par l'histoire **ouvertes** ici.

### Ce que je veux de plus
- **Bandeau permanent** en haut de tout écran de saison personnalisée : *« Saison personnalisée · ne compte pas dans ton histoire »*. Il évite la confusion entre les deux, surtout pour les joueurs qui ont déjà des carrières.
- **Création en tuiles** plutôt qu'en longue liste : la catégorie en grand (silhouette 3D qui tourne), puis les réglages en dessous.
- **Les carrières actuelles apparaissent telles quelles** dans « Mes saisons », avec une étiquette discrète « ancienne carrière » si elles viennent d'avant la migration.
- **Pas de lien dans l'autre sens** : l'histoire ne lit jamais une saison personnalisée.

### Déblocages
| Sens | Règle |
|---|---|
| Histoire → saison personnalisée | Atteindre une catégorie dans l'histoire la **débloque** (déblocage commun, comme aujourd'hui pour les carrières). |
| Saison personnalisée → histoire | Aucun. L'histoire ne requiert jamais un déblocage fait ailleurs. |
| Trophées | Un trophée gagné en saison personnalisée compte dans la vitrine commune, avec une pastille « saison personnalisée ». Les **trophées d'histoire** ne se gagnent que dans l'histoire. |

## 4. Course rapide

- Onglets : **Course, À deux, Contre-la-montre, Défi du jour, Défis de la semaine, Championnat, Éditeur** (7). L'onglet Histoire sort.
- **Titre de l'écran = nom de l'onglet** (défaut noté dans `AUDIT_JOUEUR.md`).
- Défaut noté dans `AUDIT_4.md` : les onglets dépassent à droite sur téléphone. Je veux un **indicateur de défilement** (dégradé au bord, flèche) et le **défilement automatique** vers l'onglet actif. À 7 onglets, ça tient plus facilement en largeur.
- Les **défis, scénarios, école de pilotage et coupes** restent dans « Défi du jour » pour la course rapide **et** sont repris dans l'histoire (leçons de l'acte 1, épreuves annexes, coupes d'intersaison), comme le dit le README (« en attendant de rejoindre les carrières »).

## 5. Écrans qui changent

| Écran | Changement |
|---|---|
| Pause en course | Bouton **Quitter vers l'Histoire** ou **Quitter vers la Course rapide** selon l'origine. Rappel de la manche et de l'objectif. |
| Résultats | En histoire : résumé de manche, effet sur l'objectif d'étape, scène éventuelle après la course. |
| Écran de chargement | Reste, avec une astuce **propre à l'histoire** (une phrase du mentor). |
| Tutoriel du premier lancement | Fondu dans le **prologue**. Il reste rejouable depuis Réglages › Général. |
| Messagerie | Les messages de l'histoire y arrivent aussi (invitations de l'embranchement). Fil commun, onglet « Histoire ». |
| Hall of Fame | Un fond par histoire terminée. |

## 6. Sauvegarde

### Structure
```
Stockage
├── réglages, trophées, livrée, catégories débloquées     (communs, comme aujourd'hui)
├── saisons personnalisées[]                              (carrières actuelles, intactes)
└── histoires[3]                                          (nouveau)
      ├── pilote, âge, réputation, relations
      ├── chapitre, point de reprise, voie choisie
      ├── choix faits (liste courte)
      └── lien vers la carrière-fille en cours             (une saison d'histoire est une carrière comme les autres)
```

### Je veux
- **Aucune perte** : une version de format est ajoutée ; tout ce qui existe est lu comme avant.
- **Copie de secours** et tolérance aux données abîmées (le projet les a déjà [DOC : `CORRECTIONS_6.md`]), étendues aux histoires.
- **Export / import** par texte pour une histoire entière, avec contrôle et plafonds comme les codes existants.
- **Aucun effet de bord** d'une saison personnalisée sur une histoire (test automatique : modifier l'une ne change pas l'autre).
- **Point de reprise** automatique au début de chaque chapitre et juste avant l'embranchement.

### Migration
1. Lire toutes les carrières existantes ; les placer dans « Mes saisons ». Test : le corpus de sauvegardes hostiles de l'audit 1 passe.
2. Progression de l'ancienne histoire (8 chapitres, Course rapide › Histoire) **[À CONFIRMER]** : conservée comme « Anciens chapitres » dans le hub, ou remplacée avec une explication. Décision au lot 0, selon ce que le code en fait.
3. Aucune migration irréversible sans copie de secours.

## 7. Entrées et accessibilité

- **Clavier** : Tab, Maj+Tab, Entrée / Espace (déjà là), flèches pour les cartes de l'histoire, Échap pour retour.
- **Manette** : croix directionnelle, A valider, B retour, Y menu rapide.
- **Tactile** : cartes assez grandes (cible de 48 px au moins), défilement horizontal des onglets avec indicateur.
- **Lecteurs d'écran** : chaque carte de scène a un texte de description ; chaque bouton a un nom en français et en anglais (le test des 433 boutons de l'audit 7 est rejoué).
- **Réduction des mouvements** : les caméras lentes des scènes s'arrêtent ; les fonds animés deviennent des images fixes.
- **Daltonisme** : les relations (Téo, mentor, équipe) ne reposent **jamais** sur la couleur seule (icône + mot).

## 8. Outils de test

| Outil | Rôle |
|---|---|
| Paramètres d'URL de test | `?histoire=1&chapitre=S2M4` ouvre l'histoire à un point précis ; `?voie=ovale|vitesse` force la voie. Documentés dans le README (section « Paramètres d'URL »). |
| Pilote simulé d'histoire | Le pilote IA joue l'histoire d'un bout à l'autre, en vérifiant sauvegarde, rechargement et objectifs. |
| Générateur de captures d'écrans | Une capture de chaque écran en français et en anglais, sur 6 formats (comme l'audit 1). |

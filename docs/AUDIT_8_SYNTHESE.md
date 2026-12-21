# Audit 8 · Synthèse (une page)

Le détail se trouve dans [AUDIT_8.md](AUDIT_8.md) : mesures, causes dans le code et critères de réception de chaque lot. C'est ce
document qui servira de cahier des charges pendant le travail, avec toute sa précision. Ta liste servait d'exemples : le reste a été
cherché et mesuré dans le jeu (scripts dans `tools/audit/`).

## Ce qui gâche le plaisir de jeu

| # | Problème | Solution proposée | Lot |
|---|---|---|---|
| 1 | L'IA freine pour rien et roule 6 à 9 % moins vite que le tour optimal | Elle suit le profil de vitesse optimal et utilise toute l'adhérence | A |
| 2 | En qualifs, les IA ne roulent pas ; 4 à 4,5 % d'écart entre la pole et le dernier | Les IA roulent vraiment ; écart d'environ 1,5 à 2 % | A |
| 3 | Toutes les voitures sont identiques : personne ne te rattrape | Des points forts propres à chaque écurie (ligne droite, virage rapide, virage lent) | A |
| 4 | Un seul pilote visible par écurie | Deux pilotes par écurie, même livrée, classement des constructeurs | A |
| 5 | Les monoplaces glissent (17 à 19° au braquage plein) | Adhérence de monoplace, aides au pilotage réglables (stabilité, antipatinage) | B |
| 6 | Tendres et moyennes se ressemblent (0,2 à 0,4 s d'écart) | Écart net, une température idéale par gomme, usure qui décide de la stratégie | B |
| 7 | Chaque virage commence d'un coup ; presque aucun virage rapide | Entrées progressives et règles de tracé propres à chaque catégorie | C |
| 8 | Les secteurs ne se voient que dans le classement plein écran | Encart des temps et des secteurs (violet, vert, jaune) en course | D |
| 9 | DRS automatique, sans touche ni réglage | DRS à la touche, réglable, volet qui s'ouvre | D |
| 10 | Pénalités sévères, toujours contre la voiture de derrière | Pénalités en secondes, commissaires, écran qui explique la décision | E |
| 11 | Numéros cachés ; carrosseries qui se ressemblent ; une seule tribune | Numéros visibles, une carrosserie par catégorie, 10 types de tribunes | F |
| 12 | Pas d'écurie à soi ; marques réelles impossibles sans licence | Formule pilote-patron, écuries inventées et éditeur pour les renommer | G |
| 13 | Pas de son de catégorie | Le lot 14 (moteurs, DRS, pneus) | H |
| 14 | Intersaison : l'argent ne sert plus (1,09 million après 5 saisons), le garage suit le joueur d'une catégorie à l'autre (+29 km/h sur la meilleure IA en arrivant en Grand Prix), écuries figées, règlement tiré au sort | Bilan sportif et financier, contrats sur un seul écran, pré-saison, voiture qui appartient à l'écurie, argent utile au pilote | J |
| 15 | Pas de nouvelles générations de voitures | Un cycle par catégorie (3 à 5 saisons), annoncé un an à l'avance ; nouvelle carrosserie et nouveau comportement ; hiérarchie rebattue | J |
| 16 | Les bancs ne tournent pas sur GitHub | Bancs lancés à chaque push, captures conservées | I |

## Ordre proposé

**A** (rythme), **B** (conduite), **C** (circuits), **D** (informations), **J** (intersaison et générations), puis E, F, G, H et I.
Chaque lot se termine par ses bancs, avec des seuils chiffrés écrits dans AUDIT_8.md.

## Ce que tu dois décider

1. **Écurie** : formule pilote-patron (recommandée), rester comme aujourd'hui, ou manager pur ?
2. **Marques** : écuries inventées, plus un éditeur pour les renommer chez soi ?
3. **DRS par défaut** : automatique ou à la touche ?
4. **Ordre des lots** : A, B, C, D, puis J ?
5. **Générations** : un cycle de 3 à 5 saisons, annoncé un an à l'avance ?

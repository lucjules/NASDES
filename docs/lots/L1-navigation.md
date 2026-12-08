# Lot 1 · Navigation : porte Histoire, hub, Saison personnalisée

Ce que tu as demandé : « le mode histoire doit être un onglet à lui tout seul, et l'onglet carrière doit être dans le
mode histoire, avec un bouton Saison personnalisée qui ne compte pas dans l'histoire mais qui est quand même une carrière ».

## Ce qui a changé pour le joueur
- **Accueil** : quatre portes, **HISTOIRE** (la grande, en premier), **Course rapide**, **Éditeur**, **Réglages**.
  L'ancienne porte « Carrières » disparaît de l'accueil (son code reste, cachée, pour ne rien casser).
- **Hub Histoire** (nouvel écran) : à gauche la grande carte **Mon histoire** (remplie au lot 6), à droite deux cartes :
  - **Saison personnalisée** : ouvre l'ancien écran des carrières, renommé « SAISON PERSONNALISÉE », avec un bandeau
    « Saison personnalisée · ne compte pas dans ton histoire ». Tout y est comme avant : créer, reprendre, supprimer,
    importer. Le compteur dit « 2 saisons en cours ».
  - **Anciens chapitres** : l'histoire d'origine en 8 chapitres (Odile Marchal, Téo Brandt), qui était un onglet de
    Course rapide. Elle quitte Course rapide (7 onglets au lieu de 8) et s'ouvre depuis le hub, titre « ANCIENS CHAPITRES ».
- **Retour** (bouton, Échap, bouton Retour de la manette) : saison personnalisée → hub ; anciens chapitres → hub ;
  hub → accueil. Une carrière ouverte depuis le hub revient au hub quand on la quitte.
- **Entrée sur l'accueil** reprend la dernière saison personnalisée s'il y en a une, sinon ouvre le hub
  (au lot 6 : reprend l'histoire si c'est elle la dernière partie).
- **Téléphone** : le hub passe sur une colonne sous 820 px de large.
- **Anglais** : tous les nouveaux textes sont traduits (`js/00c-lang-en-2027.js`, fichier à part pour les textes du plan 2027).

## Où c'est dans le code
- `index.html` : porte `#tStory`, écran `#storyHub`, bandeau `.cbanner` de l'écran des carrières, deux nouveaux scripts.
- `js/15zl-accueil.js` (nouveau) : `Game.showStory / hideStory / renderStory / storyAct / storyCards / lastPlay`, et les
  surcouches de l'accueil, du retour, de la pause, de l'écran des carrières et de Course rapide.
- `css/style.css` : styles du hub (`#storyHub`, `.shgrid`, `.shcard`), bandeau, bouton « Jouer le chapitre » qui ne déborde plus.
- La sauvegarde ne change pas (toujours `v:3`) : les carrières existantes apparaissent dans Saison personnalisée.

## Vérifié
- Parcours au clic (Playwright) : accueil → Histoire → Saison personnalisée → Retour → hub → Anciens chapitres → Échap
  → hub → Échap → accueil : aucune erreur, chaque écran au bon endroit, le titre « ANCIENS CHAPITRES » est bien affiché.
- Parcours de tous les boutons de l'accueil et des écrans suivants (outil `tools/harness/ui.js`) : passé avec le lot 2
  (les deux lots touchent les menus), résultat dans son rapport.
- Une carrière existante dans la sauvegarde apparaît dans Saison personnalisée et se rouvre.

## Ce que je n'ai pas fait, et pourquoi
- **La carte « Mon histoire » dit « Arrive bientôt »** : l'histoire elle-même (prologue, saisons de karting, choix
  ovale / vitesse) est le lot 6. Le hub est prêt à la recevoir (`Game.storyCards()` est remplacée là-bas).
- **Les anciens chapitres ne sont pas fusionnés avec la nouvelle histoire** : ils restent jouables tels quels, à part,
  comme prévu dans le plan (on ne supprime pas ce qui existe).
- **La porte Carrières n'est pas supprimée du HTML** : elle est cachée. Des raccourcis, le tutoriel et l'accessibilité
  y font référence ; la retirer aurait demandé de toucher à ces fichiers pour rien.

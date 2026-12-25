# Les époques

Toute la grille court avec la même génération de voiture : c'est l'époque. La liste est dans `js/05y-epoques.js`, et tout le jeu la lit là.

| Identifiant | Époque | Moteur | Ce qui change au volant |
| --- | --- | --- | --- |
| `gp60` | Années 60 | V8 | pas d'ailerons, elle glisse |
| `gp70` | Fin des années 70 | V8 | premier effet de sol, boîte à levier |
| `gp80` | Années 80, turbo | V6 turbo | puissance qui arrive d'un coup |
| `gp00` | Début des années 2000, V10 | V10 | ravitaillement, pneus rainurés |
| `gp10` | Début des années 2010, V8 | V8 | petit boost électrique, aileron mobile |
| `gp18` | Fin des années 2010, hybride | V6 hybride | énormément d'appui, batterie |
| `gp22` | 2022 à 2025, effet de sol | V6 hybride | on suit de près (époque par défaut) |
| `gp26` | 2026 | V6, moitié électrique | ailerons actifs avant et arrière |

## Règles

- Un identifiant ne change jamais : il est dans les sauvegardes et sur le réseau. On peut ajouter une époque, pas en renommer ni en retirer.
- Ne jamais enregistrer la place dans la liste, toujours l'identifiant.
- `gp22` est la voiture d'avant les époques. Une vieille sauvegarde ou un identifiant inconnu donne `gp22`.
- Ce qui existe à une époque se lit dans `rules` (aileron mobile, batterie, ravitaillement, radio, voiture de sécurité, qualifications, points…). Ne pas tester l'identifiant quand une règle suffit : une nouvelle époque marchera alors toute seule.

## S'en servir

- `Epoques.now('gp')` : l'époque de la voiture à l'écran, en course comme au menu.
- `Epoques.get('gp', id)` : une époque précise ; `Epoques.clean('gp', id)` : un identifiant sûr.
- `Epoques.list('gp')` : toutes, de la plus ancienne à la plus récente ; `Epoques.has(cat)` : la catégorie a-t-elle des époques ?

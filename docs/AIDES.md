# Aides à la conduite

Avant : une seule « Aide à la conduite » mélangeait direction et freinage. Maintenant, chaque aide se règle seule (Réglages, Pilotage).

| Réglage | Clé | Ce qu'il fait | Code |
|---|---|---|---|
| Aide à la direction | `assist` | garde le couloir quand on lâche la direction | `Assist.level` |
| Aide au freinage | `brakeA` | légère : coupe le gaz avant un virage pris trop vite ; forte : freine aussi | `Assist.brake` |
| ABS | `abs` | sans : au-delà de 88 % de pédale (63 % en plein virage), les roues avant se bloquent | `car.absOff`, `car.lockK` |
| Antipatinage | `tc` | sans : trop de gaz à basse vitesse ou en virage, l'arrière patine ; moyen : un tiers de l'effet | `car.tcOff`, `car.spinK` |
| Aide de stabilité | `esp` | retient le dérapage | `espLv` |
| Trajectoire au sol | `rline` | la ligne de course en flèches vertes, jaunes et rouges | `LigneSol` (js/11b-trajectoire.js) |

- Les anciennes sauvegardes gardent leur conduite : l'aide au freinage reprend la valeur de l'ancienne aide, ABS et antipatinage sont actifs.
- Sans aide, un pilote adroit gagne un peu : 3 % de freinage juste avant le blocage, 2 % de poussée juste avant le patinage.
  Au clavier et au doigt, gaz et frein sont à fond ou rien : mieux vaut garder ABS et antipatinage.
- ABS et antipatinage n'existent que pour le joueur, et ne changent rien sur terre, en drift, en rallycross et en Kart fun.
- La couleur de la trajectoire compare la vitesse du moment à celle permise plus loin (adhérence, freins, pluie, appui). Elle suit le mode daltonien.
  Elle est cachée à deux joueurs sur le même écran, aux stands, en rediffusion et en photo.
- Dans une carrière ou une course rapide, « Direction et freinage assistés » règle les deux d'un coup, pour cette course seulement.

Vérifier : `node tools/harness/aides.js`

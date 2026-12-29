# Le son : moteurs, pneus et musique (refonte, lot 3)

Demande : « Moteurs à revoir, pneus à revoir, musique à revoir » (questionnaire du 23 décembre). Tout reste calculé par le jeu, sans aucun fichier son.

## Ce qui n'allait pas

- **Moteurs.** Chaque moteur était une onde parfaitement identique d'un tour à l'autre. L'oreille entend tout de suite un synthétiseur.
- **Ralenti** presque inaudible sur la grille (environ 25 dB sous le plein régime).
- **Pneus.** Une seule note tenue pour les quatre roues, trop discrète sous le moteur. Rien ne prévenait avant la glisse.
- **Adversaires.** On n'entendait ni leurs passages de rapport ni leurs dérapages.
- **À la télévision et au replay**, les pétarades restaient aussi fortes de loin que de près, et toujours au centre.

## Ce qui a changé

**Moteurs** (`js/14c-moteurs.js`)
- Chaque catégorie a des boucles d'environ une seconde. Dans une boucle, chaque explosion diffère un peu : sa force, son instant, son souffle.
- Quatre boucles par moteur (mi-régime et haut régime, à fond et pied levé), fondues entre elles.
- Le tout passe dans l'échappement de la voiture : longueur du tube, résonances, sol.
- En vue intérieure, on entend davantage la boîte à air.
- Au passage de rapport, le régime vibre un court instant.
- L'électrique siffle autrement à l'accélération et en récupération.

**Pneus**
- L'avant et l'arrière ont chacun leur son. L'avant chante quand la voiture tire tout droit ou freine trop fort, l'arrière hurle en dérapage.
- La gomme gronde avant de crier : on sent la limite venir.
- Une berline chante, un slick de monoplace râpe (tableau `CRISSE`).
- Vibreurs et pneu crevé : 32 coups de roue tous différents, au lieu d'un bip régulier.

**Autour** (`js/14-sound.js`)
- Les adversaires passent leurs rapports et leurs pneus crient quand ils dérapent près de toi.
- Les pétarades et la décharge du turbo suivent la voiture, avec la distance et les murs.

## Mesures

| | Avant | Après |
|---|---|---|
| Part de souffle entre 600 et 2 500 Hz, stock-car (0 = note pure de synthé) | 0,01 | 0,11 |
| Ralenti par rapport au plein régime, stock-car | -25 dB | -15 dB |
| Pneus à 7° de dérive | -36 dBA | -34 dBA |
| Pneus à 12° de dérive | -32 dBA | -28,5 dBA |
| Calcul du son, 20 voitures (environ, machine de développement) | 8 % d'un cœur | 12 à 16 % d'un cœur |

Les sons de chaque catégorie sont calculés sur la grille, un morceau par image (3 à 20 ms), pour éviter les saccades.

Banc : `node tools/audit/son.js` (`--wav=dossier` écrit des fichiers à écouter). Les réglages d'un moteur sont dans `MOTEURS` ; le volume `g`
se règle au banc, pour que toutes les catégories soient au même niveau.

Limite : ces mesures ne remplacent pas l'oreille. Un moteur qui sonne faux se corrige avec `res`, `tube`, `grain` et `fall`.

## Les moteurs du Grand Prix, époque par époque

Clés `f1` (`gp22`) et `f11` à `f17` de `MOTEURS` ; le numéro est celui de la carrosserie (`js/05u-epoques.js`).

| Époque | Moteur | Zone rouge | Caractère |
| --- | --- | --- | --- |
| `gp60` | V8 | 9 500 tr/min | grave et ouvert, admission bruyante, longs échappements |
| `gp70` | V8 à vilebrequin plat | 11 000 | rauque et métallique |
| `gp80` | V6 turbo | 12 000 | étouffé, gros souffle du turbo, décharge et détonations au lever de pied |
| `gp00` | V10 | 19 000 | le hurlement, le plus aigu de tous |
| `gp10` | V8 | 18 000 | aigu mais plus rêche, crépite au lever de pied |
| `gp18` | V6 hybride | 12 500 | sourd, turbo et machine électrique par-dessus |
| `gp22` | V6 hybride | 13 200 | inchangé |
| `gp26` | V6, moitié électrique | 12 800 | le sifflement électrique s'entend nettement |

## Les moteurs des autres époques

La clé de `MOTEURS` est l'identifiant de l'époque ; l'époque par défaut garde le moteur d'aujourd'hui.

| Époque | Moteur | Zone rouge | Caractère |
| --- | --- | --- | --- |
| `sk70` | gros V8 | 7 000 tr/min | grave, carburateur qui avale l'air |
| `sk87` | V8 | 7 600 | plus nasal, plus mordant |
| `sk03` | V8 | 9 500 | clair et haut perché |
| `en70` | 12 cylindres à plat | 8 500 | dense et métallique, la turbine siffle derrière |
| `en88` | 6 cylindres turbo | 8 400 | sourd, grand souffle au lever de pied |
| `en14` | V4 turbo hybride | 9 000 | rauque et irrégulier, sifflement électrique |
| `rx86` | 4 cylindres gros turbo | 8 000 | le turbo bafouille entre deux virages |
| `rxe` | électrique | 13 000 | sifflement grave des réducteurs |

Volumes accordés au banc `tools/audit/son.js --parts=A`, qui vérifie aussi qu'aucune paire de moteurs ne se ressemble (4 dB d'écart de timbre au moins).

# Le vent

Avant : un souffle aigu (vers 7 000 Hz), deux volumes seulement (derrière la voiture, ou sur elle), et rien en qualifications.
Maintenant (`Vent`, `js/14b-audio2.js`), trois couches qui respirent comme des rafales : souffle, grondement, sifflement.

| À 250 km/h | Avant | Après |
|---|---|---|
| Poursuite proche, loin | -14 dB sous le moteur | -16, -18 |
| Capot, Embarquées | -9 | -11, -8 |
| Nez | -9 | -8, le plus clair |
| Cockpit ouvert | -9 | -11, grave : il bat sur le casque |
| Cockpit fermé | -9 | -19, étouffé |

- C'est la vitesse de l'air qui compte : plus fort avec le vent de face, plus faible dans l'aspiration (-7 dB). Il arrive un peu du côté d'où il souffle.
- Au replay, il s'entend de la caméra embarquée. Il s'entend aussi en qualifications.
- Réglage à part : Son, « Bruit du vent » (`vvent`), de 0 à 100 %.
- Une nouvelle vue : une ligne dans `Vent.VUES`, dans l'ordre de `ChaseCam.modes`.

Vérifier : `node tools/audit/son.js --parts=G` (`--wav=dossier` pour écouter). Mesuré, pas écouté par une oreille humaine.

# La musique

## Ce qui n'allait pas

- Des bips de synthétiseur bruts : la « guitare » et le « banjo » étaient de simples ondes, sans corde ni ampli.
- Pas de vraie mélodie : des notes tirées au hasard dans la gamme.
- Une chanson empilait des couches, sans couplet ni refrain. Tout était au centre, sans salle autour, et jouait comme une machine.

## Ce qui a changé (`js/14d-musique.js`)

- **De vrais instruments** calculés par le jeu : basse et guitares à cordes pincées, guitare saturée dans son ampli, banjo, piano électrique,
  cuivres, violon, nappes, batterie complète.
- **Des chansons construites** : intro, couplet, refrain, couplet, pont, refrain, fin (40 mesures, une à deux minutes).
- **Une mélodie par chanson**, avec un motif qui revient et retombe sur la bonne note.
- **Un vrai mixage** : stéréo, réverbération, refrain plus fort, roulements de batterie, petites irrégularités de jeu.
- Les six stations, leurs titres et les réglages ne changent pas. Le niveau est le même pour toutes (environ 6 dB d'écart avant).

Les instruments se calculent un par image avant la première mesure ; ceux de la chanson suivante se préparent pendant la précédente.
La musique coûte environ 5 à 7 % d'un cœur (0,3 à 0,5 % avant).

Banc : `node tools/audit/musique.js` (`--wav=dossier` écrit les six chansons à écouter).

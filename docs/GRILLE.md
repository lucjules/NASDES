# La grille habitée

Lot 11 du plan (« Avant le départ »). Avant : trente voitures seules sur la piste, dans tous les sports. Maintenant il y a du monde autour de chaque voiture, une scène propre à chaque sport, et tout le monde court au bord au moment de partir.

## Ce que voit le joueur

1. **La présentation** (réglage « Avant-course télé ») : météo, puis **la coutume du sport**, puis une marche entre les deux files de voitures, puis ta voiture que ton équipe quitte en courant.
2. **Sans présentation** (réglage « Non », circuit déjà présenté, course en ligne, drapeau rouge) : la même équipe est là et s'écarte. Rien n'attend.
3. **Un bouton passe tout ce qui retarde le départ** : « Passer, au départ ! » pendant la présentation, puis « Passer le tour de lancement » (ou « de formation ») pendant ce tour. Entrée, A puis X à la manette, ou le doigt. Hors ligne seulement pour le tour.

| Sport | La coutume |
| --- | --- |
| Kart | Prégrille : tu pousses ton kart, ton mécano tient les pneus lisses et les pneus pluie |
| Formule régionale | Ton ingénieure penchée sur le cockpit, ton père filme |
| Formule Espoirs | Recruteurs badgés et un patron de Grand Prix |
| Grand Prix | Couvertures chauffantes, ombrelle, une vingtaine de personnes, la télé |
| Formule électrique | Présentation sur un podium de lumière |
| Monoplaces d'ovale | Hymne en famille, la patrouille passe |
| GT, Endurance, Hypercars | Grille ouverte au public ; l'équipage ; le briefing des ingénieurs |
| Tourisme, Poids lourds | On se chambre ; le coin des routiers |
| Rallycross, Legends | Tirage au sort |
| Stock-car, Camions, Late models, Anciennes | Hymne, prière, famille, blouses blanches et image usée |
| Modifieds, Sprint cars, Midgets, Super-modifieds | Le tracteur tasse la terre ; le pick-up pousse ; les enfants touchent la voiture ; dernier coup de clé |
| Drift | Devant les juges |
| Derby, Tondeuses, Camions monstres | Le public compte à rebours |

## Dans le code

- `js/15zzha-grille.js` : le moteur (`Grille`). `peuple` place les gens, `evacue` et `fuite` les font partir, `tourne` joue la scène du sport, `passe` saute le tour de lancement.
- `js/15zzhb-grilles.js` : une fiche par sport (`GRILLES`), format en tête du fichier. Une fiche dit qui entoure une voiture (`equipe`), dans quelle tenue (`tenues`), et la scène (`scene`).
- La présentation reste dans `js/15zzh-tele.js` (plan `cout`).

**Trois sortes de personnes**, pour rester léger :

| Qui | Combien | Coût |
| --- | --- | --- |
| Silhouettes (`Fig`) | jusqu'à 150 | 370 triangles, un seul dessin pour toutes |
| Vrais corps de la réserve (`Proches`) | les 11 plus proches de la caméra, dès Très haut | 4 500 ou 13 000 triangles |
| Personnages de la scène (`Perso`) | 3 à 6, créés un par un pendant la météo, effacés après | 13 000 triangles |

Mesuré à l'arrêt sur la grille : +14 à +25 % de triangles en Hyper Max, +5 à +9 % en Ultra bas (dix personnes), 0,6 ms de calcul par image, et plus rien une fois la course partie.

## Pièges

- Une personne se place en (le long, en travers) par rapport à sa voiture (`POSTE`). `libre` refuse une place dans une voiture ou sur quelqu'un.
- La scène se joue du côté de l'allée (`m` : miroir). Une scène avec un texte ou un décor symétrique met `droit: 1`.
- La caméra d'une scène ne rentre jamais dans la voiture de devant : 9 m seulement entre deux voitures en départ lancé.
- Une coupe de caméra rend les corps de la réserve (`Fig.set`). Avant, ils restaient figés à l'ancienne place et la réserve se vidait.
- Aucun tirage au sort de la course : le banc vérifie que l'arrivée est la même au bit près sans ces gens.

## Vérifier

`node tools/harness/grille.js` (les 25 sports, 5 minutes en mode rapide). Images : `--only=kart,gp --shots=dossier --lv=6` ; aussi `--sky=night`, `--pluie`, `--w=740 --h=360`. En Hyper Max (`--lv=7`), compter une minute par image sans carte graphique.

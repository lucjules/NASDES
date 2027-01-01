# Analyse — usure pneus en qualifications et bugs frères (1er janvier 2027)

Référence demandée : F1 25 adapté à chaque discipline, réalité, fun d'abord quand la réalité est ennuyeuse.

## Cause prouvée du bug signalé

L'usure réelle augmentait en qualifications (sonde navigateur, pilote auto, Simulation :
GP 0 → 11,7 % → 23,6 % en 90 s ; kart 8,2 % ; stock-car 22,1 % ; GT 45,3 %), mais le HUD
forçait l'affichage à 0 % hors états `green`/`finished` (`js/15-game.js`, règle B52 pensée
pour la grille, appliquée trop large : en qualifs l'état vaut `qualy`). Le widget 4 pneus,
le MFD et le schéma voiture disaient la vérité, l'écran principal mentait.

## Corrigé dans cette PR

1. HUD pneus : usure réelle partout (qualifs, grille, formation).
2. Train neuf qui héritait de l'usure/température par essieu du précédent (seuil de
   resynchronisation 20 points → 0,2 point ; température 6 °C → 0,5 °C).
3. Chaleur moteur, crevaison d'usure, casse : simulées en qualifications (avant : figées à 88 °C).
4. ERS/hybride et batterie FE : simulés en qualifications (avant : mode Dépassement gratuit,
   batterie figée à 80 %). Attaque FE des IA toujours réservée à la course.
5. Carburant visible en qualifications (avant : jauge masquée alors qu'on consomme).
6. Météo : horloge de séance en qualifications (avant : figée à t=0, averse prévue jamais
   commencée ou éternelle).
7. DRS libre en qualifications GP/FE comme F1 25 (avant : zones vertes sur la minimap, aileron fermé).
8. Âge des pneus compté depuis le dernier changement de pneus, pas depuis n'importe quel
   arrêt (stop-and-go, carburant seul remettaient l'âge à zéro) ; le repair joueur pose enfin `lastTyreLap`.
9. Delta au meilleur tour : le tour de lancement/formation ne sert plus de référence.
10. Spotter et classement relatif actifs en qualifications (trafic réel, avant : aveugle).
11. Rallycross : tour joker autorisé dès le tour 1 (réel), toujours refusé au dernier tour.
12. Drift : les 14 concurrents du tableau attendent en file le long de la ligne droite
    (avant : 2 voitures seules au monde).

Vérifié : banc statique complet vert (anti-XSS, i18n 2 933 clés), sonde navigateur
GP/kart/stock/GT en qualifs + course témoin, HUD = usure réelle, zéro erreur JS.
Bancs Playwright complets : CI.

## Bugs frères prouvés, pas encore corrigés (plan priorisé)

### Priorité 1 — honnêteté de simulation
- Lancement/formation consommés sans être rendus (usure, carburant, dégâts, batterie FE)
  puis saut brutal au vert : choisir snapshot restauré ou affichage assumé partout.
- Carburant qualifs : charge 18 % parfois insuffisante pour sortie complète, panne sèche
  sans message ni retour garage.
- Stands qualifs : emplacement et limiteur non affichés, vitesse de voie non sanctionnée
  en aide 0, gêne d'une IA en tour lancé jamais jugée.
- Classement Tab et touche G faux en qualifs ; écarts affichés avant le départ.
- Temps accéléré au garage : IA sans carburant/météo/moteur/ERS pendant les pas supplémentaires.
- Secteurs qualifs : références entre segments, secteur gardé si tour ensuite annulé.
- Écran partagé J2–J4 sans télémétrie (pneus, carburant, dégâts, écarts).
- Prévisions pneus optimistes : relais calculés depuis w=0, usure du train de départ ignorée.

### Priorité 2 — fun par discipline (référence réelle/jeu)
- Drift : format lead/chase 2 runs, notation /100 ligne-angle-style, zéro sur spin,
  One More Time, mini-tournoi 16 en course rapide. (Peuplement fait dans cette PR.)
- Heats/LCQ jouables late/legends/mod/sprint et manches rallycross/kart/dirt : le format
  EST le jeu, aujourd'hui simulé.
- Stock-car : allocation de trains + option tire, pénalités US en positions
  (pass-through / tail end) au lieu de secondes F1, règles d'époque déjà écrites mais
  jamais branchées, plateaux 36, controlled cautions truck, cushion dirt évolutif.
- Monoplaces/endurance : essais libres courts, plateau par discipline (indy 27, freg 30,
  endurance 30), qualifs Indy par tracé, FE attaque obligatoire à durées au choix,
  gommes GT/proto unique et hyper 2, relais endurance hors histoire, hyperpole par classe,
  point du meilleur tour branché ou retiré.
- Derby : arène rectangulaire, timer d'agressivité, heats + feature, prix Mad Dog.
  Monster : freestyle jouable noté, bracket 1v1. Kart fun : objets, coupe 4 courses.
- En ligne : qualifications ou grille au classement, départ lancé ovale, cautions/stages
  en salon privé, durée 25 %, rating simple, TURN.
- Tourisme : lest de succès +30/+20/+10 kg. CLM : durée au choix, fantômes sans plafond.
  Championnat sur mesure : 24 manches, doublons, points de stage.
- Ambiance : réactions foule par discipline (gros angle drift, merge joker, saut monster).

Le jeu n'est pas terminé : 88 partielles de l'inventaire v2 restent, plus ce plan.

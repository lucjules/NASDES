# Des pilotes qui ont du caractère (décembre 2026)

Demande du QCM : des pilotes avec un caractère, qui se souviennent d'un accrochage. Banc : `node tools/audit/caracteres.js`.

## Avant
- Hors carrière, le caractère était tiré au sort à chaque départ : le même nom était prudent un jour et agressif le lendemain.
- Tout choc comptait comme une rancune en carrière, même quand c'était l'adversaire qui t'avait percuté. Et cette rancune ne changeait rien à sa conduite.
- Sans pénalités (règle « simple »), personne ne réagissait jamais.

## Maintenant
- **Un caractère par pilote**, le même à chaque course : dix caractères (agressif, prudent, défenseur, fragile, roi de la pluie…).
- **La rancune suit la faute**, avec les règles des commissaires. Si c'est lui le fautif, il ne t'en veut pas.
- **La réaction suit le caractère** :

| Pilote | Après un accrochage que tu as provoqué |
|---|---|
| Agressif, irrégulier, défenseur | colle en ligne droite, attaque plus, ferme la porte (à l'approche d'un freinage, sans quitter sa ligne), fait aussi plus d'erreurs |
| Prudent, fragile | te laisse de la place, n'attaque presque plus ; le fragile se trompe plus |
| Les autres | entre les deux, selon leur agressivité |

- Personne ne percute exprès. Les adversaires ont aussi des rancunes entre eux.
- **Quitte** : s'il repasse devant toi, il a eu sa revanche. Le laisser passer règle l'affaire.
- **Mémoire** : elle passe d'une course à l'autre, en carrière et en course rapide, et s'efface peu à peu (un reproche de 4 sur 10 : 11 courses propres). Une course abandonnée ne compte pas. Ni défis ni course en ligne.
- En carrière, un reproche de 4 ou plus fait de lui ton rival, comme avant.

## À l'écran
- « ! » rouge devant son nom dans la tour de classement et la fenêtre des voitures proches.
- Classement complet (Tab) : le caractère de chacun, et « t'en veut » ou « se méfie de toi ».
- Un seul message par course, quand le premier fâché est tout près.

## Mesures (GT, 10 courses de 90 s)
- Chocs forts entre voitures : 0,6 par course avant, 0,7 maintenant. Tous les chocs : 4,6 avant, 6,6 maintenant (l'écart d'une course à l'autre est aussi grand).
- En duel contre toi, sur 4 départs de 45 s : un agressif attaque 17 s, 23 s s'il est fâché ; un prudent 19 s, 1 s s'il se méfie. Portes fermées : 4 contre 8.

## Corrigé au passage : les stands
Le banc `penal.js` a montré trois accrochages dans la voie des stands, possibles aussi avant ce lot :
- deux voitures qui entrent ensemble gardent maintenant leur écart en freinant (elles se touchaient et bloquaient l'entrée 12 s) ;
- une voiture ne repart plus de sa boîte quand une autre freine pour la boîte juste devant ;
- si la boîte suivante est occupée, elle sort au pas, le temps de se décaler.

Sur 6 départs (`penal.js`, partie C) : 5 passent. Le sixième vient d'une voiture très abîmée avant son arrêt, donc plus longue à réparer.

## Code
`Humeur`, en bas de `js/10-ai.js` ; réactions dans `AI.control` ; chocs dans `Rules.contact` et `Rules.judge` ; sauvegarde : `drivers[id].grudge` (carrière) et `mem` (course rapide).

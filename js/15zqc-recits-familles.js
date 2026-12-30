'use strict';
/* =====================================================================
   15zqc. À CHAQUE SPORT SON HISTOIRE, SUITE (lot 16, docs/SCENES.md) : DONNÉES SEULEMENT, par famille. Même forme que 15zqb-recits-sports.js ;
   les lieux sont dans 06p-lieux-familles.js. gagne, podium : la première victoire et le premier podium, cadrés comme dans les autres sports.
   ===================================================================== */
const gagneSport = (w, g, t) => ({ w, d: { cam: 'deux', avec: ['lou'], g, v: { sourire: 0.9, haut: 0.3 }, qui: { h: { g: 'casque_bras', obj: 'casque', v: { sourire: 0.95 } } } }, t });
const podiumSport = (w, t) => [{ w, d: { cam: 'deux', g: 'applaudit', v: { sourire: 0.7 }, qui: { h: { g: 'tient_devant', obj: 'coupe', v: { sourire: 0.95 } } } }, t }];
Object.assign(HIST_AT, { hospi: ['#3f80cc', '#f4ead6'], boxhyper: ['#06070a', '#2a3044'], paddocktour: ['#4a88c4', '#f0e8da'], routiers: ['#3a5488', '#ffbc80'] });
Object.assign(HIST_PLACES, { hospi: HT('Le paddock des GT', 'The GT paddock'), boxhyper: HT('Le garage des Hypercars', 'The Hypercar garage'), paddocktour: HT('Le paddock du tourisme', 'The touring car paddock'), routiers: HT('Le parc des routiers', 'The truckers\' yard') });

/* ---------- 1. LE CIRCUIT ---------- */

/* GT : un client riche cherche un coéquipier rapide */
persoSport('castel', 'Edgar Castellan', HT('Client et coéquipier', 'Client and co-driver'), { sexe: 'h', age: 57, taille: 1.78, corpulence: 0.45, cheveux: 'peigne', chev: 'gris', visage: { joues: 0.3, nezLarge: 0.2 }, tenue: { type: 'pilote', c1: 0x7a1f2b, c2: 0xf0ece4, motif: 3 }, coiffe: [{ type: 'lunettes', solaires: false, c1: 0x3a2a1a }] }, { hair: '#9a9a9a', hs: 'swept', top: '#7a1f2b', acc: 'glasses', age: 1 });
recitSport('gt', {
  lieu: 'hospi', chef: 'castel',
  depart: [
    { d: { cam: 'terrasse', avec: ['castel'] }, t: HT('Un tapis, des parasols, des verres qui tintent. Ici, on regarde les courses assis. Un homme en combinaison neuve te fait signe.', 'A carpet, parasols, clinking glasses. Here, people watch races sitting down. A man in a brand-new suit waves at you.') },
    { w: 'castel', d: { cam: 'deux', g: 'parle', v: { sourire: 0.5 } }, t: HT('Edgar Castellan. J\'ai vendu des ascenseurs toute ma vie. Maintenant, je veux aller vite sur du plat.', 'Edgar Castellan. I sold lifts all my life. Now I want to go fast on the flat.') },
    { w: 'castel', d: { cam: 'epaule', g: 'main_coeur', v: { sourire: 0.35, haut: 0.3 } }, t: HT('J\'ai la voiture. Il me manque la vitesse. Toi, on m\'a dit que c\'était l\'inverse.', 'I have the car. I\'m missing the speed. I\'m told you\'re the other way round.') },
    { d: { cam: 'voiture', avec: ['castel'] }, t: HT('Elle est devant le garage. {nk} voitures au départ, et la sienne est la seule sans une rayure. Pour l\'instant.', 'It\'s outside the garage. {nk} cars on the grid, and his is the only one without a scratch. For now.') },
    { w: 'hero', ask: [
      { t: HT('Et si je l\'abîme ?', 'What if I damage it?'), fx: { rep: 1 }, then: [{ w: 'castel', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.5 } }, t: HT('Je l\'ai mise dans le mur jeudi. Tu ne peux pas faire pire. Enfin, si. Mais plus vite.', 'I put it in the wall on Thursday. You can\'t do worse. Well, you can. But faster.') }] },
      { t: HT('Vous attendez quoi de moi ?', 'What do you expect from me?'), fx: { rep: 1 }, then: [{ w: 'castel', d: { cam: 'gros', g: 'pointe', v: { sourire: 0.4 } }, t: HT('Que tu me dises la vérité sur mes chronos. Mes invités, eux, applaudissent tout.', 'To tell me the truth about my lap times. My guests clap at everything.') }] }
    ] }
  ],
  avance: [
    { w: 'berenice', d: { cam: 'deux', avec: ['castel'], g: 'mains_dos', v: { sourire: 0.2 } }, t: HT('Bérénice Arbelot. Je dirige une équipe d\'usine. J\'ai comparé tes tours à ceux de mes pilotes. Ils n\'ont pas aimé la réunion.', 'Bérénice Arbelot. I run a works team. I compared your laps with my drivers\'. They didn\'t enjoy the meeting.') },
    { w: 'castel', d: { cam: 'gros', g: 'main_coeur', v: { sourire: 0.45, haut: 0.4 } }, t: HT('Un contrat d\'usine… Je t\'ai trouvé avant elle. Note-le quelque part. Moi, je l\'ai déjà fait encadrer.', 'A works contract… I found you before she did. Write that down somewhere. I\'ve already had it framed.') }
  ],
  win: gagneSport('castel', 'acclame', HT('On a gagné ! Enfin, toi. Mais c\'est mon nom sur la portière, et je compte en abuser tout l\'hiver.', 'We won! Well, you did. But it\'s my name on the door, and I plan to abuse that all winter.')),
  pod: podiumSport('castel', HT('Un podium. J\'ai quarante invités sur la terrasse et pas un seul qui comprend le règlement. Ils sont fous de joie.', 'A podium. I\'ve got forty guests on the terrace and not one who understands the rules. They\'re over the moon.'))
});

/* Endurance : un casque posé sur un lit de camp */
recitSport('endu', {
  lieu: 'stands', chef: 'berenice',
  depart: [
    { d: { cam: 'lit', avec: ['berenice', 'noa'] }, t: HT('Trois heures du matin, une pluie fine. Ton casque est posé sur un lit de camp. Le lit est fait. Personne n\'a dormi dedans.', 'Three in the morning, light rain. Your helmet sits on a camp bed. The bed is made. Nobody has slept in it.') },
    { w: 'berenice', d: { cam: 'deux', g: 'parle', v: { sourire: 0.15 } }, t: HT('Bérénice Arbelot. En endurance, on ne te demande pas d\'être rapide. On te demande de l\'être encore à l\'aube.', 'Bérénice Arbelot. In endurance, nobody asks you to be fast. We ask you to still be fast at dawn.') },
    { w: 'noa', d: { cam: 'epaule', g: 'accoude', o: { y: 1.02 }, v: { sourire: 0.4 } }, t: HT('Noa, ton coéquipier. On partage la voiture, le siège et les sandwiches. Je prends toujours celui au thon. Désolé.', 'Noa, your co-driver. We share the car, the seat and the sandwiches. I always take the tuna one. Sorry.') },
    { d: { cam: 'roue', avec: ['berenice', 'noa'] }, t: HT('Derrière les toits, la grande roue tourne toute la nuit. Les mécanos dorment assis, sur les pneus du prochain arrêt.', 'Behind the roofs, the big wheel turns all night. The mechanics sleep sitting up, on the tyres for the next stop.') },
    { w: 'hero', ask: [
      { t: HT('Comment on tient toute la nuit ?', 'How do you last the whole night?'), fx: { rep: 1 }, then: [{ w: 'berenice', d: { cam: 'gros', g: 'bras_croises', v: { sourire: 0.3 } }, t: HT('On ne pense qu\'au prochain relais. Celui d\'après n\'existe pas. C\'est un mensonge, mais il marche.', 'You only think of the next stint. The one after doesn\'t exist. It\'s a lie, but it works.') }] },
      { t: HT('Et les 24 Heures des Peupliers ?', 'And the Peupliers 24 Hours?'), fx: { rep: 1 }, then: [{ w: 'berenice', d: { cam: 'gros', g: 'mains_dos', v: { triste: 0.1, haut: 0.3 } }, t: HT('J\'y ai fini deuxième. Quatre fois. Alors on ne prononce pas ce nom avant le petit déjeuner.', 'I\'ve finished second there. Four times. So we don\'t say that name before breakfast.') }] }
    ] }
  ],
  avance: [
    { w: 'noa', d: { cam: 'deux', avec: ['berenice'], g: 'pointe', v: { sourire: 0.6, haut: 0.4 } }, t: HT('Regarde ce qu\'elle a accroché au mur du stand. Une invitation. Les Peupliers. Vingt-quatre heures. Avec nos deux noms.', 'Look what she pinned to the pit wall. An invitation. The Peupliers 24 Hours. With both our names on it.') },
    { w: 'berenice', d: { cam: 'gros', g: 'tient_devant', obj: 'papier', v: { sourire: 0.35 } }, t: HT('J\'ai rayé « deuxième » de mon vocabulaire. Dormez. C\'est un ordre, et c\'est le dernier qui sera agréable.', 'I\'ve crossed "second" out of my vocabulary. Sleep. That\'s an order, and it\'s the last pleasant one.') }
  ],
  win: gagneSport('berenice', 'main_coeur', HT('Première victoire. Les mécanos pleurent, et ils diront que c\'est la fatigue. Laisse-les dire.', 'First win. The mechanics are crying, and they\'ll say it\'s the tiredness. Let them.')),
  pod: podiumSport('berenice', HT('Sur le podium. Tu as le visage noir, les yeux rouges, et un sourire de gosse. C\'est la tenue officielle.', 'On the podium. Black face, red eyes, and a kid\'s smile. That\'s the official uniform.'))
});

/* Hypercars : le garage noir, les disques encore rouges */
persoSport('thea', 'Théa Vandel', HT('Cheffe ingénieure', 'Chief engineer'), { sexe: 'f', age: 44, taille: 1.74, peau: 'noire', teint: 0xffe0cc, cheveux: 'court', chev: 'noir', visage: { fin: 0.3, pommettes: 0.4 }, tenue: { type: 'polo', c1: 0x20222c, c2: 0x7b4dd6, pant: 0x16181d }, coiffe: [{ type: 'audio' }] }, { skin: '#7a4a30', hair: '#141414', hs: 'short', top: '#20222c', acc: 'headset' });
recitSport('hyper', {
  lieu: 'boxhyper', chef: 'thea',
  depart: [
    { d: { cam: 'disques', avec: ['thea'] }, t: HT('Un garage noir. La voiture vient de rentrer. On a baissé les lumières pour mieux voir : les disques de frein brillent encore, tout rouges.', 'A black garage. The car has just come in. They turned the lights down to see better: the brake discs are still glowing, bright red.') },
    { w: 'thea', d: { cam: 'deux', g: 'bras_croises', v: { sourire: 0.2 } }, t: HT('Théa Vandel. Huit cents degrés. N\'approche pas la main. Un stagiaire a essayé. Il travaille aux ressources humaines, maintenant.', 'Théa Vandel. Eight hundred degrees. Keep your hand away. An intern tried once. He works in human resources now.') },
    { d: { cam: 'ecrans', avec: ['thea'] }, t: HT('Des ingénieurs par rangées. Chacun surveille une seule chose. L\'un d\'eux ne regarde que ta roue avant gauche. Toute la journée.', 'Engineers in rows. Each watches a single thing. One of them only looks at your front left wheel. All day long.') },
    { w: 'hero', ask: [
      { t: HT('Et moi, qui me surveille ?', 'And who watches me?'), fx: { rep: 1 }, then: [{ w: 'thea', d: { cam: 'gros', g: 'pointe', v: { sourire: 0.4 } }, t: HT('Moi. Ton cœur est à cent douze en ce moment. Respire.', 'I do. Your heart rate is a hundred and twelve right now. Breathe.') }] },
      { t: HT('Elle a un point faible ?', 'Does it have a weak point?'), fx: { rep: 1 }, then: [{ w: 'thea', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.45 } }, t: HT('Oui. Entre le volant et le siège. Ne le prends pas mal, c\'est vrai pour tout le monde.', 'Yes. Between the wheel and the seat. Don\'t take it badly, it\'s true for everyone.') }] }
    ] }
  ],
  avance: [
    { w: 'thea', d: { cam: 'deux', g: 'tablette', obj: 'tablette', v: { sourire: 0.4 } }, t: HT('J\'ai passé la nuit sur une simulation. Les 24 Heures des Peupliers, mille fois, avec tes chiffres. On en gagne quatre cent douze.', 'I spent the night on a simulation. The Peupliers 24 Hours, a thousand times, with your numbers. We win four hundred and twelve.') },
    { w: 'thea', d: { cam: 'gros', g: 'poing', v: { sourire: 0.35, haut: 0.3 } }, t: HT('Il reste une place au mur, à côté des autres plaques. J\'ai déjà mesuré.', 'There\'s one space left on the wall, next to the other plaques. I\'ve already measured it.') }
  ],
  win: gagneSport('thea', 'poing', HT('Première victoire. La marge d\'erreur était de deux pour cent. J\'ai adoré ces deux pour cent.', 'First win. The margin of error was two per cent. I loved those two per cent.')),
  pod: podiumSport('thea', HT('Premier podium. L\'ingénieur de la roue avant gauche demande un autographe. Sur la roue.', 'First podium. The front left wheel engineer wants an autograph. On the wheel.'))
});

/* Tourisme : les tentes serrées, et un rival qui ne s'arrête jamais de parler */
persoSport('nour', 'Nour Khelifi', HT('Cheffe d\'équipe, ancienne pilote', 'Team boss, former driver'), { sexe: 'f', age: 46, taille: 1.65, peau: 'claire', teint: 0xd9ab80, cheveux: 'queue', chev: 'noir', visage: { pommettes: 0.3, rond: 0.2 }, tenue: { type: 'polo', c1: 0x7a1f2b, c2: 0xf0ece4, pant: 0x2a2f3a } }, { skin: '#c48a64', hair: '#1a1210', hs: 'tied', top: '#7a1f2b' });
persoSport('gus', 'Gus Péralta', HT('Ton rival de la tente d\'à côté', 'Your rival from the tent next door'), { sexe: 'h', age: 33, taille: 1.8, corpulence: 0.25, cheveux: 'epais', chev: 'brun', barbe: 0.35, visage: { bouche: 0.3, machoire: 0.2 }, tenue: { type: 'pilote_ouverte', c1: 0xe8a21c, c2: 0x15171c, motif: 4 } }, { hair: '#2b1a10', hs: 'swept', top: '#e8a21c' });
recitSport('tour', {
  lieu: 'paddocktour', chef: 'nour',
  depart: [
    { d: { cam: 'tentes', avec: ['nour', 'gus'] }, t: HT('Les tentes se touchent, les portières aussi. {nk} voitures, et tout le monde entend les excuses de tout le monde.', 'The tents touch, and so do the doors. {nk} cars, and everybody hears everybody\'s excuses.') },
    { w: 'nour', d: { cam: 'deux', g: 'hanches', v: { sourire: 0.4 } }, t: HT('Nour Khelifi. J\'ai couru ici douze ans. Règle numéro un : on touche, mais on ne pousse pas. Règle numéro deux : c\'est toujours l\'autre qui a poussé.', 'Nour Khelifi. I raced here for twelve years. Rule one: you can touch, but you don\'t push. Rule two: it was always the other one who pushed.') },
    { w: 'gus', d: { cam: 'epaule', g: 'hausse', v: { sourire: 0.7 } }, t: HT('Gus Péralta, la tente d\'à côté. Joli rétroviseur. Profites-en, il te reste jusqu\'à dimanche.', 'Gus Péralta, the tent next door. Nice wing mirror. Enjoy it, you\'ve got until Sunday.') },
    { w: 'hero', ask: [
      { t: HT('Tu le verras de derrière.', 'You\'ll be seeing it from behind.'), fx: { rep: 1, riv: 1 }, then: [{ w: 'gus', d: { cam: 'gros', g: 'pointe', v: { sourire: 0.85, haut: 0.3 } }, t: HT('Ah ! Celui-là, je l\'aime bien. Je vais l\'abîmer doucement.', 'Ha! I like this one. I\'ll break you in gently.') }] },
      { t: HT('Et ces plaques de plomb, là ?', 'And those lead plates over there?'), fx: { rep: 1 }, then: [{ w: 'nour', d: { cam: 'lest', g: 'pointe', v: { sourire: 0.4 } }, t: HT('Le lest. Quand tu gagnes, on alourdit ta voiture. C\'est la seule médaille qui pèse quarante kilos.', 'Ballast. When you win, they make your car heavier. It\'s the only medal that weighs forty kilos.') }] }
    ] }
  ],
  avance: [
    { w: 'gus', d: { cam: 'deux', avec: ['nour'], g: 'bras_croises', v: { sourire: 0.25, haut: 0.3 } }, t: HT('Un type d\'une usine est passé. Il a demandé la tente d\'à côté. La mienne, je me suis dit. Non. La tienne.', 'A man from a works team came by. He asked for the tent next door. Mine, I thought. No. Yours.') },
    { w: 'nour', d: { cam: 'gros', g: 'tient_devant', obj: 'papier', v: { sourire: 0.5 } }, t: HT('Un volant d\'usine à la clé. Il veut encore voir trois courses. Et tes deux rétroviseurs à l\'arrivée.', 'There\'s a works seat at stake. He wants to see three more races. And both your mirrors at the finish.') }
  ],
  win: gagneSport('nour', 'acclame', HT('Première victoire ! Va chercher ton lest, va. Je n\'ai jamais été aussi contente de porter du plomb.', 'First win! Go and get your ballast. I\'ve never been so happy to carry lead.')),
  pod: podiumSport('nour', HT('Podium. Et les deux rétroviseurs. Gus en a perdu un, il dit que c\'est une évolution aérodynamique.', 'Podium. With both mirrors. Gus lost one, he says it\'s an aero upgrade.'))
});

/* Poids lourds : un routier te prête son vieux camion */
persoSport('raoul', 'Raoul Bastide', HT('Routier, propriétaire du camion', 'Trucker, and owner of the truck'), { sexe: 'h', age: 59, taille: 1.84, corpulence: 1, barbe: 1, cheveux: 'court', chev: 'gris', visage: { nezLarge: 0.4, joues: 0.4 }, tenue: { type: 'chemise', c1: 0x9a3a2a, pant: 0x33507a }, coiffe: [{ type: 'casquette', c1: 0x2a4a3a, c2: 0xe8e4d8, filet: true }] }, { hair: '#8a8a8a', hs: 'cap', top: '#9a3a2a', age: 1 });
recitSport('heavy', {
  lieu: 'routiers', chef: 'raoul',
  depart: [
    { d: { cam: 'voiture', avec: ['raoul'] }, t: HT('Cinq tonnes, un million de kilomètres. Il a livré des tomates, des pianos et un cirque. Dimanche, il court.', 'Five tonnes, a million kilometres. It has delivered tomatoes, pianos and a circus. On Sunday, it races.') },
    { w: 'raoul', d: { cam: 'deux', g: 'hanches', v: { sourire: 0.5 } }, t: HT('Raoul Bastide. C\'est mon camion. Je te le prête. S\'il a une rayure, elle était là. S\'il en a deux, on en parle.', 'Raoul Bastide. That\'s my truck. I\'m lending it to you. If it has one scratch, it was there before. If it has two, we\'ll talk.') },
    { w: 'raoul', d: { cam: 'epaule', g: 'parle', v: { sourire: 0.25, haut: 0.3 } }, t: HT('Freine avant. Quand tu penses que c\'est trop tôt, c\'est déjà un peu tard. Et arrose les freins, sinon ils fument plus que moi.', 'Brake early. When you think it\'s too soon, it\'s already a bit late. And cool the brakes with water, or they\'ll smoke more than I do.') },
    { d: { cam: 'grill', avec: ['raoul'] }, t: HT('Le grill fume, les klaxons répondent aux klaxons. {nk} camions au départ, et une seule file d\'attente : celle des saucisses.', 'The grill is smoking, horns answer horns. {nk} trucks on the grid, and only one queue: the one for sausages.') },
    { w: 'hero', ask: [
      { t: HT('Pourquoi vous me le prêtez ?', 'Why are you lending it to me?'), fx: { rep: 1 }, then: [{ w: 'raoul', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.4 } }, t: HT('Mon dos ne veut plus. Lui, il a encore envie. Il fallait bien que quelqu\'un monte.', 'My back has had enough. The truck hasn\'t. Somebody had to climb in.') }] },
      { t: HT('Un jour, j\'aurai le mien.', 'One day I\'ll have my own.'), fx: { rep: 2 }, then: [{ w: 'raoul', d: { cam: 'gros', g: 'pouce', v: { sourire: 0.65 } }, t: HT('J\'ai dit la même chose à ton âge. J\'ai mis onze ans. Essaie de faire mieux.', 'I said the same thing at your age. It took me eleven years. Try to do better.') }] }
    ] }
  ],
  avance: [
    { w: 'raoul', d: { cam: 'deux', g: 'tient_devant', obj: 'carnet', v: { sourire: 0.4 } }, t: HT('J\'ai fait les comptes. Tes primes, moins le gasoil, moins les saucisses. Il ne te manque plus beaucoup pour ton propre camion.', 'I did the sums. Your prize money, minus diesel, minus sausages. You\'re not far off a truck of your own.') },
    { d: { cam: 'gros', avec: ['raoul'], qui: { h: { g: 'tient_devant', v: { sourire: 0.5, haut: 0.3 }, vers: [0, 1.0, 0.4] } } }, t: HT('Il pose une vieille clé dans ta main. Pas celle du camion. Celle de son garage. « Il te faudra bien une place où le mettre. »', 'He puts an old key in your hand. Not the truck\'s. His garage\'s. "You\'ll need somewhere to park it."') }
  ],
  win: gagneSport('raoul', 'acclame', HT('Première victoire ! Tu entends les klaxons ? Il y en a pour jusqu\'à minuit. Les voisins sont prévenus depuis 1998.', 'First win! Hear those horns? They\'ll go on till midnight. The neighbours were warned back in 1998.')),
  pod: podiumSport('raoul', HT('Un podium avec mon vieux camion. Je vais lui offrir une vidange. À toi, une saucisse. Chacun son carburant.', 'A podium with my old truck. It gets an oil change. You get a sausage. To each their fuel.'))
});

/* Monoplaces d'ovale : un ancien te fait marcher le long du mur (lieu : speedway, 06o) */
persoSport('wendell', 'Wendell Pike', HT('Ancien vainqueur des 500', 'Former winner of the 500'), { sexe: 'h', age: 74, taille: 1.74, peau: 'agee', teint: 0xe8c4a4, cheveux: 'court', chev: 'blanc', visage: { fin: 0.3, nezLong: 0.3, oreilles: 0.4 }, tenue: { type: 'chemisette', motif: 1, c1: 0xf0ece0, c2: 0x1f4d8a, pant: 0x6a6456 }, coiffe: [{ type: 'casquette', c1: 0x1f4d8a, c2: 0xf0ece0 }] }, { skin: '#e8c4a4', hair: '#e8e8e4', hs: 'cap', top: '#f0ece0', age: 1 });
recitSport('indy', {
  lieu: 'speedway', chef: 'wendell',
  depart: [
    { d: { cam: 'mur', avec: ['wendell'] }, t: HT('Le Grand Ovale se remplit. Un vieil homme t\'attend au bord de la piste. Lui, il ne regarde pas les tribunes. Il regarde le mur, comme on regarde un cheval.', 'The Big Oval is filling up. An old man is waiting at the edge of the track. He isn\'t looking at the stands. He\'s looking at the wall, the way you\'d look at a horse.') },
    { w: 'wendell', d: { cam: 'deux', g: 'montre', v: { sourire: 0.3 } }, t: HT('Wendell Pike. Marche avec moi. Personne ne devrait rouler à trois cent cinquante à côté d\'un mur sans lui avoir dit bonjour.', 'Wendell Pike. Walk with me. Nobody should do two hundred and twenty miles an hour next to a wall without saying hello to it first.') },
    { w: 'wendell', d: { cam: 'epaule', g: 'pointe', v: { sourire: 0.15, haut: 0.3 } }, t: HT('Tu vois ces traces noires ? Chacune, c\'est quelqu\'un qui a cru avoir encore dix centimètres. Celle-là, c\'est la mienne. 1979.', 'See those black marks? Each one is somebody who thought they had four more inches. That one\'s mine. 1979.') },
    { w: 'hero', ask: [
      { t: HT('Et vous êtes revenu ?', 'And you came back?'), fx: { rep: 1 }, then: [{ w: 'wendell', d: { cam: 'gros', g: 'main_coeur', v: { sourire: 0.5 } }, t: HT('L\'année d\'après. J\'ai gagné les 500. Le mur n\'a pas de mémoire. Toi, il faut que tu en aies.', 'The year after. I won the 500. The wall has no memory. You need to have one.') }] },
      { t: HT('Comment on passe tout près sans le toucher ?', 'How do you run close without touching?'), fx: { rep: 1 }, then: [{ w: 'wendell', d: { cam: 'gros', g: 'parle', v: { sourire: 0.4 } }, t: HT('Tu ne le regardes pas. Tu regardes où tu veux aller. Ça marche aussi pour le reste.', 'You don\'t look at it. You look where you want to go. Works for everything else too.') }] }
    ] }
  ],
  avance: [
    { w: 'wendell', d: { cam: 'deux', g: 'tient_devant', obj: 'papier', v: { sourire: 0.4 } }, t: HT('J\'ai gardé ça pour quelqu\'un. Mon billet d\'engagement aux 500 du Grand Ovale. J\'ai demandé qu\'on en imprime un à ton nom.', 'I\'ve been keeping this for someone. My entry slip for the Big Oval 500. I asked them to print one with your name on it.') },
    { d: { cam: 'mur', avec: ['wendell'] }, t: HT('Quarante mille personnes, et il n\'en voit aucune. Il regarde le mur, puis toi, puis le mur. On dirait qu\'il fait les présentations.', 'Forty thousand people, and he doesn\'t see one of them. He looks at the wall, then at you, then at the wall. As if he were introducing you.') }
  ],
  win: gagneSport('wendell', 'main_coeur', HT('Première victoire. J\'ai retiré ma casquette. La dernière fois, c\'était pour un mariage.', 'First win. I took my cap off. Last time I did that was for a wedding.')),
  pod: podiumSport('wendell', HT('Dans les trois. Et pas une trace sur le mur. Il m\'a dit de te féliciter.', 'Top three. And not a mark on the wall. It told me to congratulate you.'))
});

/* ---------- 2. LES PETITS OVALES ET LA TERRE ---------- */
Object.assign(HIST_AT, { ovaleville: ['#2c4278', '#ffb070'], ovaleclub: ['#3f86d0', '#e8eef0'], ovaleforge: ['#060a18', '#2a2f4a'], ovaleretro: ['#2c4278', '#ffb070'], motel: ['#0a1230', '#4a3460'] });
Object.assign(HIST_PLACES, { ovaleville: HT('L\'ovale de ta ville', 'Your home town oval'), ovaleclub: HT('La piste du club', 'The club track'), ovaleforge: HT('L\'ovale, sous les projecteurs', 'The oval, under the lights'), ovaleretro: HT('L\'ovale des Anciennes', 'The classics oval'), motel: HT('Un motel, au bord de la route', 'A motel, by the road') });

/* Late models : ton nom peint à la main, par la voisine */
persoSport('josette', 'Josette Pradel', HT('Voisine, peintre en lettres', 'Neighbour, sign painter'), { sexe: 'f', age: 64, taille: 1.6, corpulence: 0.4, cheveux: 'chignon', chev: 'gris', visage: { rond: 0.3, joues: 0.4 }, tenue: { type: 'salopette', c1: 0x33507a, c2: 0xe8c04a, sale: 0.3 }, coiffe: [{ type: 'lunettes', solaires: false, c1: 0x8a2a2a }] }, { hair: '#b0b0b0', hs: 'bun', top: '#33507a', acc: 'glasses', age: 1 });
recitSport('late', {
  lieu: 'ovaleville', chef: 'josette',
  depart: [
    { d: { cam: 'pots', avec: ['josette'] }, t: HT('Trois pots de peinture devant ta voiture. Ton nom est sur la portière, peint à la main. On voit encore les traits de crayon.', 'Three pots of paint in front of your car. Your name is on the door, painted by hand. You can still see the pencil lines.') },
    { w: 'josette', d: { cam: 'deux', g: 'essuie', v: { sourire: 0.55 } }, t: HT('Josette Pradel, du numéro douze. J\'ai peint l\'enseigne du boucher, celle du coiffeur, et maintenant toi. Tu es le seul qui bouge.', 'Josette Pradel, from number twelve. I painted the butcher\'s sign, the barber\'s, and now you. You\'re the only one that moves.') },
    { d: { cam: 'tribunes', avec: ['josette'] }, t: HT('Vendredi soir. {nk} voitures, et des tribunes où tout le monde connaît ta mère. Certains ont apporté une nappe.', 'Friday night. {nk} cars, and stands where everyone knows your mother. Some of them brought a tablecloth.') },
    { w: 'hero', ask: [
      { t: HT('Et si je raye la peinture ?', 'What if I scratch the paint?'), fx: { rep: 1 }, then: [{ w: 'josette', d: { cam: 'gros', g: 'hanches', v: { sourire: 0.5 } }, t: HT('Tu vas la rayer. Tout le monde la raye. J\'ai pris le grand pot.', 'You will scratch it. Everyone does. I bought the big pot.') }] },
      { t: HT('Qui sont les deux, tout en haut ?', 'Who are those two, right at the top?'), fx: { rep: 1 }, then: [{ w: 'josette', d: { cam: 'gros', g: 'pointe', v: { sourire: 0.2, haut: 0.4 } }, t: HT('Une grande équipe. Ils viennent une fois par mois. Ils s\'assoient loin pour qu\'on ne les voie pas. On ne voit qu\'eux.', 'A big team. They come once a month. They sit far away so nobody sees them. They\'re all anyone sees.') }] }
    ] }
  ],
  avance: [
    { d: { cam: 'tribunes', avec: ['josette'] }, t: HT('Les deux du dernier rang sont descendus de trois marches. Le mois dernier, c\'était deux. Toute la tribune a compté.', 'The two from the back row have come down three steps. Last month it was two. The whole stand counted.') },
    { w: 'josette', d: { cam: 'gros', g: 'parle', v: { sourire: 0.45, haut: 0.3 } }, t: HT('Ils m\'ont demandé comment s\'écrit ton nom. J\'ai répondu : comme sur la portière. En plus cher.', 'They asked me how you spell your name. I said: like on the door. But more expensive.') }
  ],
  win: gagneSport('josette', 'acclame', HT('Première victoire ! Ce soir, je peins une petite étoile sous ton nom. J\'ai laissé de la place pour les autres.', 'First win! Tonight I\'m painting a little star under your name. I left room for the others.')),
  pod: podiumSport('josette', HT('Dans les trois premiers ! Le boucher a crié ton prénom. Il n\'avait plus crié depuis l\'inondation.', 'Top three! The butcher shouted your name. He hadn\'t shouted since the flood.'))
});

/* Legends : le club, de quatorze à soixante et onze ans */
persoSport('fernand', 'Fernand Loubet', HT('Président du club, et pilote', 'Club president, and driver'), { sexe: 'h', age: 71, taille: 1.7, corpulence: 0.45, cheveux: 'court', chev: 'blanc', barbe: 0.3, visage: { nezLarge: 0.3, joues: 0.4, oreilles: 0.3 }, tenue: { type: 'polo', c1: 0xc99a5b, c2: 0x3a2a1a, pant: 0x4a4438 }, coiffe: [{ type: 'casquette', c1: 0x3a2a1a, c2: 0xc99a5b }] }, { hair: '#e8e8e4', hs: 'cap', top: '#c99a5b', age: 1 });
persoSport('lili', 'Lili Loubet', HT('Pilote du club, quatorze ans', 'Club driver, aged fourteen'), { sexe: 'f', age: 14, taille: 1.55, cheveux: 'queue', chev: 'roux', oeil: 2, tenue: { type: 'pilote', c1: 0x2f7a4a, c2: 0xf0ece0, motif: 2, num: 63 } }, { skin: '#f0cdb0', hair: '#b0562a', hs: 'tied', top: '#2f7a4a' });
recitSport('legends', {
  lieu: 'ovaleclub', chef: 'fernand',
  depart: [
    { at: 'motel', d: { cam: 'enseigne', avec: ['fernand'] }, t: HT('Un motel, un parking, une voiture des années trente sur une remorque. Le club voyage ensemble : onze personnes, trois chambres.', 'A motel, a car park, a nineteen-thirties car on a trailer. The club travels together: eleven people, three rooms.') },
    { w: 'fernand', at: 'motel', d: { cam: 'deux', g: 'parle', v: { sourire: 0.55 } }, t: HT('Fernand Loubet, président. Je ronfle. Tu dors avec Momo, il ronfle aussi, mais plus grave.', 'Fernand Loubet, club president. I snore. You\'re sharing with Momo. He snores too, but lower.') },
    { at: 'ovaleclub', d: { cam: 'tableau', avec: ['fernand', 'lili'] }, t: HT('Le lendemain, le tableau du club. Des prénoms et des âges. Quatorze ans, soixante et onze ans. {nk} voitures toutes pareilles.', 'The next day, the club board. First names and ages. Fourteen, seventy-one. {nk} identical cars.') },
    { w: 'lili', at: 'ovaleclub', d: { cam: 'epaule', g: 'bras_croises', v: { sourire: 0.6, haut: 0.3 } }, t: HT('Lili. Le président, c\'est mon grand-père. Je le bats une fois sur deux. L\'autre fois, je le laisse gagner.', 'Lili. The president\'s my grandad. I beat him one time out of two. The other time, I let him win.') },
    { w: 'hero', at: 'ovaleclub', ask: [
      { t: HT('Et moi, tu me laisseras gagner ?', 'And me, will you let me win?'), fx: { rep: 1 }, then: [{ w: 'lili', at: 'ovaleclub', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.75 } }, t: HT('Tu as quel âge ? Alors non.', 'How old are you? Then no.') }] },
      { t: HT('Il y a une prime, au moins ?', 'Is there prize money, at least?'), fx: { rep: 1 }, then: [{ w: 'fernand', at: 'ovaleclub', d: { cam: 'gros', g: 'pouce', v: { sourire: 0.6 } }, t: HT('Oui. Elle paie l\'essence, le motel et les frites. Dans cet ordre. Certains soirs, on s\'arrête à l\'essence.', 'Yes. It pays for petrol, the motel and chips. In that order. Some nights we stop at petrol.') }] }
    ] }
  ],
  avance: [
    { w: 'fernand', d: { cam: 'deux', avec: ['lili'], g: 'tient_devant', obj: 'carnet', v: { sourire: 0.45 } }, t: HT('J\'ai rempli le carnet du club. Pour la première fois en trente ans, un membre rentre chez lui avec plus d\'argent qu\'au départ. C\'est toi.', 'I filled in the club ledger. For the first time in thirty years, a member is going home with more money than he left with. It\'s you.') },
    { w: 'lili', d: { cam: 'gros', g: 'bras_croises', v: { sourire: 0.3, haut: 0.4 } }, t: HT('Bon. Montre-moi comment tu passes le deuxième virage. Mais tu ne dis à personne que j\'ai demandé.', 'Fine. Show me how you take turn two. But don\'t tell anyone I asked.') }
  ],
  win: gagneSport('fernand', 'applaudit', HT('Première victoire ! Tradition du club : le vainqueur choisit la chambre. Prends celle sans Momo.', 'First win! Club tradition: the winner picks the room. Take the one without Momo.')),
  pod: podiumSport('fernand', HT('Dans les trois. Ma petite-fille est furieuse. C\'est le plus beau compliment de la journée.', 'Top three. My granddaughter is furious. It\'s the finest compliment of the day.'))
});

/* Super-modifieds : le châssis qu'on a soudé soi-même */
persoSport('rita', 'Rita Solano', HT('Soudeuse, constructrice de la voiture', 'Welder, builder of the car'), { sexe: 'f', age: 43, taille: 1.71, muscle: 0.45, peau: 'claire', teint: 0xe0b48c, cheveux: 'court', chev: 'noir', visage: { carre: 0.2, pommettes: 0.3 }, tenue: { type: 'salopette', c1: 0x3a3a44, c2: 0x9b5de5, sale: 0.6 }, coiffe: [{ type: 'bonnet', c1: 0x5a3a8a, c2: 0x3a3a44 }] }, { skin: '#c99870', hair: '#1a1210', hs: 'cap', top: '#3a3a44' });
recitSport('smod', {
  lieu: 'ovaleforge', chef: 'rita',
  depart: [
    { at: 'motel', d: { cam: 'remorque', avec: ['rita'] }, t: HT('Minuit, parking du motel. La voiture est sur la remorque. Quelqu\'un tape dessus au marteau, sans se presser.', 'Midnight, motel car park. The car is on the trailer. Someone is hitting it with a hammer, taking their time.') },
    { w: 'rita', at: 'motel', d: { cam: 'deux', g: 'hanches', v: { sourire: 0.35 } }, t: HT('Rita Solano. Chaque tube de cette voiture, c\'est moi qui l\'ai soudé. Le patron du motel a appelé deux fois. Il a fini par tenir la lampe.', 'Rita Solano. I welded every tube in that car. The motel owner complained twice. In the end he held the torch.') },
    { at: 'ovaleforge', d: { cam: 'chassis', avec: ['rita'] }, t: HT('Sous les projecteurs, un châssis nu et une gerbe d\'étincelles. Un moteur énorme, décalé d\'un côté. L\'aileron est plus grand que ta chambre.', 'Under the lights, a bare chassis and a shower of sparks. A huge engine, shifted to one side. The wing is bigger than your room.') },
    { w: 'hero', at: 'ovaleforge', ask: [
      { t: HT('Pourquoi tout est de travers ?', 'Why is everything crooked?'), fx: { rep: 1 }, then: [{ w: 'rita', at: 'ovaleforge', d: { cam: 'gros', g: 'parle', v: { sourire: 0.45 } }, t: HT('Parce qu\'on ne tourne qu\'à gauche. En ligne droite, elle fait peur. Ça tombe bien, il n\'y en a presque pas.', 'Because we only turn left. In a straight line, it\'s frightening. Luckily, there\'s hardly any.') }] },
      { t: HT('C\'est solide ?', 'Is it strong?'), fx: { rep: 1 }, then: [{ w: 'rita', at: 'ovaleforge', d: { cam: 'gros', g: 'poing', v: { sourire: 0.4 } }, t: HT('Tape dedans. Non, pas toi. Un mur.', 'Hit it with something. Not your hand. A wall.') }] }
    ] }
  ],
  avance: [
    { w: 'rita', d: { cam: 'deux', g: 'essuie', v: { sourire: 0.4 } }, t: HT('Trois types ont photographié mes soudures pendant ta course. Trois. D\'habitude, ils les photographient après, sur l\'épave.', 'Three guys photographed my welds during your race. Three. They usually photograph them afterwards, on the wreck.') },
    { w: 'rita', d: { cam: 'gros', g: 'tient_devant', obj: 'papier', v: { sourire: 0.5 } }, t: HT('La prime de ce soir paie l\'acier du prochain châssis. Celui-là, je le dessine à ta taille. Ne grandis plus.', 'Tonight\'s prize money buys the steel for the next chassis. I\'m building that one to your size. Stop growing.') }
  ],
  win: gagneSport('rita', 'poing', HT('Première victoire ! J\'ai soudé la date sur l\'arceau. Tu ne pourras jamais l\'effacer, et moi non plus.', 'First win! I welded the date onto the roll bar. You can never erase it, and neither can I.')),
  pod: podiumSport('rita', HT('Un podium, et la voiture est entière. Je ne sais pas quoi faire de ma soirée.', 'A podium, and the car\'s in one piece. I don\'t know what to do with my evening.'))
});

/* Modifieds : la terre dans les draps du motel */
recitSport('mod', {
  lieu: 'terre', chef: 'gaby',
  depart: [
    { at: 'motel', d: { cam: 'enseigne', avec: ['gaby'] }, t: HT('Chambre dix-sept. Il y a de la terre rouge dans la douche, dans les draps, et tu n\'as pas encore couru.', 'Room seventeen. There\'s red dirt in the shower, in the sheets, and you haven\'t even raced yet.') },
    { w: 'gaby', at: 'motel', d: { cam: 'deux', g: 'hanches', v: { sourire: 0.5 } }, t: HT('Gaby Fontanel. Une piste par soir, un motel par piste. À la fin de la semaine, on compte. Si on compte longtemps, c\'est bon signe.', 'Gaby Fontanel. A track a night, a motel a track. At the end of the week, we count. If the counting takes a while, it\'s a good sign.') },
    { at: 'terre', d: { cam: 'tracteur', avec: ['gaby'] }, t: HT('Le tracteur fait son dernier tour. La terre est brune, lourde, presque vivante. Dans une heure, elle aura changé.', 'The tractor does its last lap. The dirt is brown, heavy, almost alive. In an hour, it will have changed.') },
    { w: 'hero', at: 'terre', ask: [
      { t: HT('Changé comment ?', 'Changed how?'), fx: { rep: 1 }, then: [{ w: 'gaby', at: 'terre', d: { cam: 'gros', g: 'parle', v: { sourire: 0.35 } }, t: HT('Elle sèche, elle brille, elle glisse. Regarde sa couleur, pas ton compte-tours. Le tracteur en sait plus que nous deux.', 'It dries, it shines, it gets slick. Watch the colour, not your rev counter. The tractor knows more than both of us.') }] },
      { t: HT('Et la douche ?', 'What about the shower?'), fx: { rep: 1 }, then: [{ w: 'gaby', at: 'terre', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.65 } }, t: HT('Après la course. Avant, c\'est du gaspillage.', 'After the race. Before, it\'s a waste of water.') }] }
    ] }
  ],
  avance: [
    { w: 'gaby', d: { cam: 'deux', avec: ['jade'], g: 'tient_devant', obj: 'carnet', v: { sourire: 0.45 } }, t: HT('J\'ai compté la semaine. L\'essence, les pneus, le motel. Il reste de quoi vivre. Je recompte, ça ne m\'était pas arrivé depuis longtemps.', 'I counted the week. Fuel, tyres, motel. There\'s enough left to live on. I\'m counting again, that hasn\'t happened in a while.') },
    { w: 'jade', d: { cam: 'epaule', g: 'bras_croises', v: { sourire: 0.3, haut: 0.2 } }, t: HT('Jade Lasserre. Ici, c\'est ma terre. Tu commences à bien la lire. Continue, je m\'ennuyais.', 'Jade Lasserre. This is my dirt. You\'re starting to read it well. Keep going, I was getting bored.') }
  ],
  win: gagneSport('gaby', 'leve', HT('Première victoire ! Tu ne la vois pas, ta combinaison était bleue ce matin. Maintenant, elle est à nous.', 'First win! You can\'t see it, but your suit was clean this morning. Now it\'s one of ours.')),
  pod: podiumSport('gaby', HT('Podium. Essuie ta visière. Non, laisse. Ça fait plus vrai sur la photo.', 'Podium. Wipe your visor. No, leave it. It looks better in the photo.'))
});

/* Sprint cars : la route, la remorque, et la prime du soir */
persoSport('otto', 'Otto Kessling', HT('Chef d\'équipe, chauffeur et cuisinier', 'Crew chief, driver and cook'), { sexe: 'h', age: 55, taille: 1.86, corpulence: 0.35, muscle: 0.4, cheveux: 'court', chev: 'blond', barbe: 0.8, visage: { carre: 0.3, nezBosse: 0.3 }, tenue: { type: 'meca', c1: 0xc02a34, c2: 0x15171c, pant: 0x2a2c34, sale: 0.4 }, coiffe: [{ type: 'casquette', c1: 0x15171c, c2: 0xe63946 }] }, { hair: '#c8a860', hs: 'cap', top: '#c02a34', age: 1 });
recitSport('sprint', {
  lieu: 'terre', chef: 'otto',
  depart: [
    { at: 'motel', d: { cam: 'remorque', avec: ['otto'] }, t: HT('Quatre cents kilomètres depuis ce matin. L\'aileron ne rentre pas sous l\'auvent du motel. On dort, elle reste dehors.', 'Four hundred kilometres since this morning. The wing won\'t fit under the motel roof. You sleep, the car stays outside.') },
    { w: 'otto', at: 'motel', d: { cam: 'deux', g: 'parle', v: { sourire: 0.35 } }, t: HT('Otto Kessling. Je conduis le camion, je règle la voiture, je fais les pâtes. Ne critique qu\'une seule des trois choses.', 'Otto Kessling. I drive the truck, I set up the car, I cook the pasta. You may criticise only one of the three.') },
    { at: 'terre', d: { cam: 'voiture', avec: ['otto'] }, t: HT('Un moteur, un aileron, et presque rien entre les deux. Pas de démarreur, pas de boîte. On la pousse, elle rugit.', 'An engine, a wing, and hardly anything in between. No starter, no gearbox. You push it, it roars.') },
    { w: 'hero', at: 'terre', ask: [
      { t: HT('Combien paie la victoire, ce soir ?', 'What does a win pay tonight?'), fx: { rep: 1 }, then: [{ w: 'otto', at: 'terre', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.45 } }, t: HT('Assez pour arriver à la prochaine course. C\'est tout ce qu\'on demande à une victoire.', 'Enough to get to the next race. That\'s all you can ask of a win.') }] },
      { t: HT('Et ces films, sur ma visière ?', 'And these films on my visor?'), fx: { rep: 1 }, then: [{ w: 'otto', at: 'terre', d: { cam: 'gros', g: 'montre', v: { sourire: 0.35 } }, t: HT('Tu en arraches un quand tu ne vois plus. Quand il n\'y en a plus, tu suis le bruit.', 'You tear one off when you can\'t see. When you run out, you follow the noise.') }] }
    ] }
  ],
  avance: [
    { w: 'otto', d: { cam: 'deux', g: 'tient_devant', obj: 'papier', v: { sourire: 0.5 } }, t: HT('Une enveloppe. Le speaker dit que le public est venu pour toi. Le patron de la piste a ajouté un billet. Il ne fait jamais ça.', 'An envelope. The announcer says the crowd came for you. The track owner added a note. He never does that.') },
    { w: 'otto', d: { cam: 'gros', g: 'main_coeur', v: { sourire: 0.6, haut: 0.3 } }, t: HT('Ce soir, on dort dans un hôtel avec un ascenseur. Et je mets du fromage dans les pâtes.', 'Tonight we sleep in a hotel with a lift. And I\'m putting cheese in the pasta.') }
  ],
  win: gagneSport('otto', 'leve', HT('Première victoire ! Monte sur l\'aileron, c\'est la coutume. Je l\'ai soudé pour ça. Pour l\'appui aussi, mais surtout pour ça.', 'First win! Climb on the wing, it\'s the custom. I built it for that. For downforce too, but mostly for that.')),
  pod: podiumSport('otto', HT('Dans les trois ! Tu as avalé un demi-kilo de terre. Garde de la place pour les pâtes.', 'Top three! You swallowed half a kilo of dirt. Save some room for the pasta.'))
});

/* Midgets : une toute petite voiture, un très vieux monsieur */
persoSport('achille', 'Achille Bonnard', HT('Collectionneur, propriétaire de la voiture', 'Collector, owner of the car'), { sexe: 'h', age: 76, taille: 1.66, cheveux: 'court', chev: 'blanc', visage: { fin: 0.3, nezLong: 0.3, oreilles: 0.5 }, tenue: { type: 'chemisette', motif: 1, c1: 0xe8dcc0, c2: 0xff7a59, pant: 0x6a5a48 }, coiffe: [{ type: 'chapeau', cow: false, c1: 0xcdb88a, c2: 0x7a2a1a }] }, { skin: '#e8c4a4', hair: '#f0f0ec', hs: 'cap', top: '#e8dcc0', age: 1 });
recitSport('midget', {
  lieu: 'terre', chef: 'achille',
  depart: [
    { at: 'motel', d: { cam: 'remorque', avec: ['achille'] }, t: HT('Elle est si petite que le gérant du motel a demandé si c\'était un jouet. Le vieux monsieur a répondu oui.', 'It\'s so small the motel manager asked if it was a toy. The old man said yes.') },
    { w: 'achille', at: 'motel', d: { cam: 'deux', g: 'mains_dos', v: { sourire: 0.55 } }, t: HT('Achille Bonnard. Je l\'ai rentrée dans ma chambre, une fois. J\'avais peur qu\'elle prenne froid. Ma femme a dormi dans la voiture.', 'Achille Bonnard. I brought it into my room once. I was afraid it would catch cold. My wife slept in the car.') },
    { at: 'terre', d: { cam: 'tribunes', avec: ['achille'] }, t: HT('Des fanions, une petite piste, des gradins tout près. Ici, les enfants touchent les voitures avant le départ. {nk} voitures.', 'Bunting, a little track, stands right up close. Here, children touch the cars before the start. {nk} cars.') },
    { w: 'hero', at: 'terre', ask: [
      { t: HT('Vous l\'avez conduite, vous ?', 'Did you ever drive it?'), fx: { rep: 1 }, then: [{ w: 'achille', at: 'terre', d: { cam: 'gros', g: 'main_coeur', v: { sourire: 0.45 } }, t: HT('Quarante ans. Puis mes genoux ont dit non. Mes yeux, eux, disent toujours oui. Alors conduis bien, je regarde.', 'Forty years. Then my knees said no. My eyes still say yes. So drive well, I\'m watching.') }] },
      { t: HT('Elle est vraiment rapide ?', 'Is it really fast?'), fx: { rep: 1 }, then: [{ w: 'achille', at: 'terre', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.7 } }, t: HT('Quatre cents kilos, trois cent cinquante chevaux. Fais le calcul. Non, ne le fais pas.', 'Four hundred kilos, three hundred and fifty horsepower. Do the maths. No, don\'t.') }] }
    ] }
  ],
  avance: [
    { d: { cam: 'gros', avec: ['achille'], w: 'achille', qui: { h: { g: 'accroupi', v: { sourire: 0.6 } }, achille: { g: 'applaudit', v: { sourire: 0.6 } } } }, t: HT('Après la course, une petite fille attend près de la voiture. Elle ne veut pas d\'autographe. Elle veut savoir quand elle pourra essayer.', 'After the race, a little girl is waiting by the car. She doesn\'t want an autograph. She wants to know when she can have a go.') },
    { w: 'achille', d: { cam: 'deux', g: 'tient_devant', obj: 'papier', v: { sourire: 0.5 } }, t: HT('Les primes de l\'été sont à toi. Et ça aussi : les papiers de la voiture. Pas ce soir. Mais je les ai sortis du tiroir.', 'The summer\'s prize money is yours. And so is this: the car\'s papers. Not tonight. But I\'ve taken them out of the drawer.') }
  ],
  win: gagneSport('achille', 'main_coeur', HT('Première victoire. Elle n\'avait plus gagné depuis 1986. Je lui ai murmuré la nouvelle. Elle le savait déjà.', 'First win. It hadn\'t won since 1986. I whispered the news to it. It already knew.')),
  pod: podiumSport('achille', HT('Un podium ! La coupe est plus haute que la voiture. Il va falloir une deuxième remorque.', 'A podium! The trophy is taller than the car. We\'ll need a second trailer.'))
});

/* Anciennes : une voiture retrouvée sous une bâche, restaurée pièce par pièce */
persoSport('lucien', 'Lucien Farge', HT('Mécano, à la retraite depuis hier', 'Mechanic, retired since yesterday'), { sexe: 'h', age: 72, taille: 1.75, corpulence: 0.15, cheveux: 'peigne', chev: 'blanc', visage: { nezLong: 0.4, fin: 0.2 }, tenue: { type: 'meca', c1: 0xf2f2ee, c2: 0x8f9a94, c3: 0xf2f2ee, pant: 0xe6e6de }, coiffe: [{ type: 'lunettes', solaires: false, c1: 0x3a2a1a }] }, { skin: '#e8c4a4', hair: '#f0f0ec', hs: 'swept', top: '#f2f2ee', acc: 'glasses', age: 1 });
recitSport('retro', {
  lieu: 'ovaleretro', chef: 'lucien',
  depart: [
    { at: 'garage', d: { cam: 'baches', avec: ['lucien'] }, t: HT('Un hangar, trois bâches, quarante ans de poussière. Sous celle du fond, on devine une aile. Personne n\'y a touché depuis 1983.', 'A shed, three tarps, forty years of dust. Under the one at the back, you can make out a wing. Nobody has touched it since 1983.') },
    { w: 'lucien', at: 'garage', d: { cam: 'deux', g: 'essuie', v: { sourire: 0.3 } }, t: HT('Lucien Farge. J\'ai fermé ce hangar moi-même. Je m\'étais juré de ne le rouvrir que pour quelqu\'un de patient. Tu es patient ?', 'Lucien Farge. I locked this shed myself. I swore I\'d only open it again for someone patient. Are you patient?') },
    { w: 'hero', at: 'garage', ask: [
      { t: HT('Non.', 'No.'), fx: { rep: 1 }, then: [{ w: 'lucien', at: 'garage', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.6 } }, t: HT('Moi non plus. On fera semblant tous les deux.', 'Neither am I. We\'ll both pretend.') }] },
      { t: HT('Elle roule encore ?', 'Does it still run?'), fx: { rep: 1 }, then: [{ w: 'lucien', at: 'garage', d: { cam: 'gros', g: 'main_coeur', v: { sourire: 0.45 } }, t: HT('Il manque le carburateur, un phare, et une souris a mangé le siège. À part ça, elle n\'attend que toi.', 'The carburettor\'s missing, so is a headlight, and a mouse ate the seat. Apart from that, it\'s only waiting for you.') }] }
    ] },
    { at: 'ovaleretro', d: { cam: 'voiture', avec: ['lucien'] }, t: HT('Six mois plus tard, l\'ovale au soleil couchant. Elle a gardé une bosse. Lucien a dit : celle-là, on n\'y touche pas, elle a une histoire.', 'Six months later, the oval at sunset. It kept one dent. Lucien said: we\'re not touching that one, it has a story.') }
  ],
  avance: [
    { w: 'lucien', d: { cam: 'deux', g: 'montre', v: { sourire: 0.45 } }, t: HT('Un collectionneur a appelé. Il a le carburateur d\'origine. Il ne le vend pas. Il le donne, si on continue de courir.', 'A collector called. He has the original carburettor. He won\'t sell it. He\'ll give it to us, if we keep racing.') },
    { w: 'lucien', d: { cam: 'gros', g: 'parle', v: { sourire: 0.4, haut: 0.3 } }, t: HT('Pièce par pièce. C\'est comme ça qu\'on répare une voiture. Et un vieux mécano, apparemment.', 'Piece by piece. That\'s how you mend a car. And an old mechanic, apparently.') }
  ],
  win: gagneSport('lucien', 'main_coeur', HT('Elle a gagné. À son âge. Je vais pleurer un peu, et après je vérifie l\'huile.', 'It won. At its age. I\'m going to cry a little, then I\'ll check the oil.')),
  pod: podiumSport('lucien', HT('Un podium. On m\'a proposé une fortune pour elle, dans le paddock. J\'ai dit qu\'elle avait déjà rendez-vous dimanche prochain.', 'A podium. Someone in the paddock offered me a fortune for it. I said it already had plans next Sunday.'))
});

/* ---------- 3. RALLYCROSS ET DRIFT ---------- */
Object.assign(HIST_AT, { clairiere: ['#93a4b0', '#d6dde0'], parking: ['#0a0a24', '#4a2a5c'], affiche: ['#4a86c4', '#f4e4c8'], arene: ['#060a18', '#4a3426'], kermesse: ['#4488cc', '#f2ecd8'], stade: ['#060a18', '#3a2048'] });
Object.assign(HIST_PLACES, { clairiere: HT('Une clairière, dans la brume', 'A clearing, in the mist'), parking: HT('Un parking, la nuit', 'A car park, at night'), affiche: HT('Le mur du village', 'The village wall'), arene: HT('L\'arène du comté', 'The county arena'), kermesse: HT('La kermesse', 'The village fair'), stade: HT('Le stade', 'The stadium') });

/* Rallycross : une clairière dans la brume, et l'invitation sur la glace */
persoSport('aino', 'Aino Lehtola', HT('Cheffe d\'équipe, ancienne reine de la glace', 'Team boss, former ice queen'), { sexe: 'f', age: 49, taille: 1.73, cheveux: 'long', chev: 'blond', oeil: 1, visage: { fin: 0.3, pommettes: 0.4 }, tenue: { type: 'veste', c1: 0x5a8212, c2: 0x20242c, motif: 2, pant: 0x2a303c } }, { skin: '#f2d6c0', hair: '#e0c88a', hs: 'long', top: '#5a8212' });
recitSport('rx', {
  lieu: 'clairiere', chef: 'aino',
  depart: [
    { d: { cam: 'brume', avec: ['aino'] }, t: HT('Une clairière, sept heures. La brume est posée sur les sapins comme un drap. Quelque part dedans, un moteur se réveille mal.', 'A clearing, seven o\'clock. The mist lies on the fir trees like a sheet. Somewhere inside it, an engine is waking up in a bad mood.') },
    { w: 'aino', d: { cam: 'deux', g: 'bras_croises', v: { sourire: 0.25 } }, t: HT('Aino Lehtola. Moitié terre, moitié asphalte. Tu ne seras jamais sur le bon pneu. Personne ne l\'est. C\'est très juste.', 'Aino Lehtola. Half dirt, half tarmac. You\'ll never be on the right tyre. Nobody is. It\'s very fair.') },
    { d: { cam: 'feu', avec: ['aino'] }, t: HT('Autour du fût qui brûle, les mécanos se chauffent les mains. Ils ont trois minutes pour changer un train avant. Ils parlent de football.', 'Around the burning barrel, the mechanics warm their hands. They get three minutes to change a front end. They\'re talking about football.') },
    { w: 'hero', ask: [
      { t: HT('Et le tour joker, je le prends quand ?', 'When do I take the joker lap?'), fx: { rep: 1 }, then: [{ w: 'aino', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.4 } }, t: HT('Quand les autres ne s\'y attendent pas. Donc ne me le demande pas aussi fort.', 'When the others don\'t expect it. So don\'t ask me so loudly.') }] },
      { t: HT('Vous courez encore, vous ?', 'Do you still race?'), fx: { rep: 1 }, then: [{ w: 'aino', d: { cam: 'gros', g: 'mains_dos', v: { sourire: 0.35 } }, t: HT('Seulement sur la glace, une fois par an. Sur invitation. On n\'invite que ceux qui n\'ont pas peur du silence.', 'Only on ice, once a year. By invitation. They only invite people who aren\'t afraid of silence.') }] }
    ] }
  ],
  avance: [
    { w: 'aino', d: { cam: 'deux', g: 'tient_devant', obj: 'papier', v: { sourire: 0.4 } }, t: HT('Une lettre pour toi. Le papier est froid, c\'est normal. Un lac gelé, douze pilotes, pas de public. Tu es sur la liste.', 'A letter for you. The paper\'s cold, that\'s normal. A frozen lake, twelve drivers, no crowd. You\'re on the list.') },
    { w: 'aino', d: { cam: 'gros', g: 'pointe', v: { sourire: 0.55, haut: 0.3 } }, t: HT('J\'y serai aussi. À partir de là, je ne suis plus ta cheffe. Je suis la voiture devant toi.', 'I\'ll be there too. From then on, I\'m not your boss. I\'m the car in front of you.') }
  ],
  win: gagneSport('aino', 'poing', HT('Première victoire. Chez moi, on dit « pas mal ». C\'est le plus long discours que j\'aie jamais fait.', 'First win. Where I come from, we say "not bad". That\'s the longest speech I\'ve ever made.')),
  pod: podiumSport('aino', HT('Un podium en bottes, de la boue jusqu\'aux sourcils. Voilà. Maintenant tu fais du rallycross.', 'A podium in wellies, mud up to your eyebrows. There. Now you\'re doing rallycross.'))
});

/* Drift : un parking la nuit, des notes au marqueur */
persoSport('mika', 'Mika Toran', HT('Préparateur, à la lumière du téléphone', 'Tuner, by phone light'), { sexe: 'h', age: 29, taille: 1.77, peau: 'asie', cheveux: 'epais', chev: 'noir', visage: { fin: 0.3 }, tenue: { type: 'tshirt', c1: 0x15171c, c2: 0xf15bb5, motif: 1, pant: 0x2a2f3a }, coiffe: [{ type: 'casquette', c1: 0xf15bb5, c2: 0x15171c, envers: true }] }, { skin: '#e8c8a4', hair: '#15151a', hs: 'cap', top: '#15171c' });
persoSport('selma', 'Selma Roque', HT('Juge', 'Judge'), { sexe: 'f', age: 52, taille: 1.69, cheveux: 'court', chev: 'gris', visage: { fin: 0.4, pommettes: 0.3, nezLong: 0.2 }, tenue: { type: 'polo', c1: 0x16181d, c2: 0xf15bb5, pant: 0x20242c }, coiffe: [{ type: 'lunettes', solaires: false, c1: 0xf15bb5 }], acc: [{ type: 'badge', c1: 0xf15bb5 }] }, { hair: '#9a9a9a', hs: 'short', top: '#16181d', acc: 'glasses', age: 1 });
recitSport('drift', {
  lieu: 'parking', chef: 'mika',
  depart: [
    { d: { cam: 'cercle', avec: ['mika', 'selma'] }, t: HT('Minuit, le parking d\'un centre commercial. Les voitures forment un cercle. Il n\'y a pas de ligne d\'arrivée. Il y a une table.', 'Midnight, a shopping centre car park. The cars form a circle. There\'s no finish line. There\'s a table.') },
    { w: 'mika', d: { cam: 'deux', g: 'telephone', v: { sourire: 0.5 } }, t: HT('Mika. J\'ai monté ta voiture ici, place quarante-deux, à la lumière de mon téléphone. Il reste six pour cent. Fais vite.', 'Mika. I built your car right here, bay forty-two, by the light of my phone. Six per cent left. Be quick.') },
    { d: { cam: 'ardoises', avec: ['mika', 'selma'] }, t: HT('Trois ardoises blanches, trois marqueurs. Ici, le chrono ne sert à rien. On te note, comme à l\'école, mais avec de la fumée.', 'Three white boards, three markers. Lap times mean nothing here. You get graded, like at school, but with smoke.') },
    { w: 'selma', d: { cam: 'epaule', g: 'bras_croises', v: { sourire: 0.1, haut: 0.3 } }, t: HT('Selma Roque. L\'angle, la vitesse, l\'enchaînement. Je n\'ai jamais mis cent. J\'ai mis quatre-vingt-dix-neuf une fois. Je le regrette encore.', 'Selma Roque. Angle, speed, linking the corners. I have never given a hundred. I gave a ninety-nine once. I still regret it.') },
    { w: 'hero', ask: [
      { t: HT('J\'aurai votre premier cent.', 'I\'ll get your first hundred.'), fx: { rep: 2 }, then: [{ w: 'selma', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.3 } }, t: HT('J\'ai acheté ce marqueur en 2011. Il est encore plein. Bonne chance.', 'I bought this marker in 2011. It\'s still full. Good luck.') }] },
      { t: HT('Qu\'est-ce que vous regardez en premier ?', 'What do you look at first?'), fx: { rep: 1 }, then: [{ w: 'selma', d: { cam: 'gros', g: 'pointe', v: { sourire: 0.2 } }, t: HT('Tes mains. Si elles se battent avec le volant, je baisse mon marqueur.', 'Your hands. If they\'re fighting the wheel, I put my marker down.') }] }
    ] }
  ],
  avance: [
    { w: 'selma', d: { cam: 'deux', avec: ['mika'], g: 'tient_devant', obj: 'carnet', v: { sourire: 0.2 } }, t: HT('Je garde un carnet avec les pilotes dont je connais le style les yeux fermés. Il y a onze noms. J\'ai ajouté le tien ce soir.', 'I keep a notebook of drivers whose style I know with my eyes closed. There are eleven names. I added yours tonight.') },
    { w: 'mika', d: { cam: 'gros', g: 'mains_tete', v: { sourire: 0.8, haut: 0.6 } }, t: HT('Tu te rends compte ? Le carnet ! Je croyais que c\'était une légende. Je l\'ai photographié. C\'est flou. Je m\'en fiche.', 'Do you realise? The notebook! I thought it was a legend. I took a photo. It\'s blurry. I don\'t care.') }
  ],
  win: gagneSport('mika', 'danse', HT('Première victoire ! Il ne reste rien des pneus arrière. Rien. J\'encadre ce rien.', 'First win! There\'s nothing left of the rear tyres. Nothing. I\'m framing that nothing.')),
  pod: podiumSport('mika', HT('Dans les trois ! On voit ta fumée sur les photos de la ville voisine. Ils ont appelé les pompiers.', 'Top three! Your smoke shows up in photos from the next town. They called the fire brigade.'))
});

/* ---------- 4. LE SPECTACLE : une affiche collée sur un mur ---------- */

/* Derby : le dernier qui roule gagne */
persoSport('bebert', 'Bébert Moulinet', HT('Soudeur, trois fois champion du comté', 'Welder, three-time county champion'), { sexe: 'h', age: 48, taille: 1.72, corpulence: 0.7, muscle: 0.4, cheveux: 'court', chev: 'roux', barbe: 0.9, visage: { nezBosse: 0.6, joues: 0.4 }, tenue: { type: 'salopette', c1: 0x4a5a72, c2: 0xe8a21c, sale: 0.8 }, coiffe: [{ type: 'casquette', c1: 0x2a2c30, c2: 0xe8a21c, filet: true }] }, { hair: '#b0562a', hs: 'cap', top: '#4a5a72' });
recitSport('derby', {
  lieu: 'arene', chef: 'bebert',
  depart: [
    { at: 'affiche', d: { cam: 'affiche', avec: ['bebert'] }, t: HT('Une affiche encore mouillée de colle. Le dernier qui roule gagne. En bas, au stylo, quelqu\'un a écrit : « on prend les débutants ».', 'A poster still wet with glue. Last one running wins. At the bottom, in pen, someone has written: "beginners welcome".') },
    { w: 'bebert', at: 'affiche', d: { cam: 'deux', g: 'pointe', v: { sourire: 0.6 } }, t: HT('C\'est moi qui ai écrit ça. Bébert Moulinet, soudeur. J\'ai une voiture sans vitres, sans phares et sans avenir. Elle est pour toi.', 'I wrote that. Bébert Moulinet, welder. I\'ve got a car with no windows, no lights and no future. It\'s yours.') },
    { at: 'arene', d: { cam: 'epaves', avec: ['bebert'] }, t: HT('Samedi soir, l\'arène. Un tas d\'épaves fume encore de la manche d\'avant. {nk} voitures au départ. Une seule repartira.', 'Saturday night, the arena. A pile of wrecks is still smoking from the last heat. {nk} cars at the start. Only one will drive out.') },
    { w: 'hero', at: 'arene', ask: [
      { t: HT('Un conseil ?', 'Any advice?'), fx: { rep: 1 }, then: [{ w: 'bebert', at: 'arene', d: { cam: 'gros', g: 'parle', v: { sourire: 0.5 } }, t: HT('Tape avec l\'arrière. Devant, il y a le radiateur. Et tes genoux.', 'Hit with the back end. The radiator\'s at the front. So are your knees.') }] },
      { t: HT('Et les freins ?', 'What about the brakes?'), fx: { rep: 1 }, then: [{ w: 'bebert', at: 'arene', d: { cam: 'gros', g: 'cornes', v: { sourire: 0.85, haut: 0.3 } }, t: HT('Les autres voitures. C\'est à ça qu\'elles servent.', 'The other cars. That\'s what they\'re for.') }] }
    ] }
  ],
  avance: [
    { at: 'affiche', d: { cam: 'affiche', avec: ['bebert'] }, t: HT('Lundi matin, le même mur. Une nouvelle affiche. Sous « grand derby », il y a maintenant ton nom, presque aussi gros.', 'Monday morning, the same wall. A new poster. Under "big derby", there\'s now your name, nearly as big.') },
    { w: 'bebert', at: 'affiche', d: { cam: 'gros', g: 'main_coeur', v: { sourire: 0.6 } }, t: HT('La vedette du comté. J\'ai eu mon nom là-dessus trois ans. Fais attention, la boulangère va commencer à t\'offrir des croissants.', 'The star of the county. My name was up there for three years. Careful, the baker will start giving you free croissants.') }
  ],
  win: gagneSport('bebert', 'cornes', HT('Dernier debout ! Il te reste une portière et demie. C\'est une de plus que moi, à ma première.', 'Last one standing! You\'ve got a door and a half left. That\'s one more than I had, my first time.')),
  pod: podiumSport('bebert', HT('Dans les trois ! La voiture est morte. Ne pleure pas, elle l\'était déjà quand je l\'ai achetée.', 'Top three! The car\'s dead. Don\'t cry, it was dead when I bought it.'))
});

/* Tondeuses : le maire, le jambon, le nain de jardin */
persoSport('firmin', 'Firmin Lavigne', HT('Maire du village, et arbitre', 'Village mayor, and referee'), { sexe: 'h', age: 63, taille: 1.7, corpulence: 0.8, cheveux: 'peigne', chev: 'gris', visage: { rond: 0.4, joues: 0.5 }, tenue: { type: 'costume', c1: 0x23324a, c2: 0xa02030 }, acc: [{ type: 'medaille', c1: 0x1d4fd8 }] }, { hair: '#9a9a9a', hs: 'swept', top: '#23324a', age: 1 });
persoSport('ginette', 'Ginette Roy', HT('Championne en titre, 69 ans', 'Reigning champion, aged 69'), { sexe: 'f', age: 69, taille: 1.58, corpulence: 0.3, cheveux: 'chignon', chev: 'blanc', visage: { rond: 0.3, joues: 0.4 }, tenue: { type: 'chemise', c1: 0xc8446a, pant: 0x4a6a3a }, coiffe: [{ type: 'chapeau', cow: false, c1: 0xe0c67e, c2: 0xc8446a }] }, { hair: '#f0f0ec', hs: 'bun', top: '#c8446a', age: 1 });
recitSport('mower', {
  lieu: 'kermesse', chef: 'firmin',
  depart: [
    { at: 'affiche', d: { cam: 'affiche', avec: ['firmin'] }, t: HT('Course de tondeuses. À gagner : un jambon. L\'affiche ne plaisante pas. Personne, dans ce village, ne plaisante avec ça.', 'Lawnmower race. First prize: a ham. The poster isn\'t joking. Nobody in this village jokes about this.') },
    { w: 'firmin', at: 'affiche', d: { cam: 'deux', g: 'parle', v: { sourire: 0.45 } }, t: HT('Firmin Lavigne, maire. J\'ai été élu trois fois. Deux fois pour la route, une fois pour la course de tondeuses.', 'Firmin Lavigne, mayor. I\'ve been elected three times. Twice for the road, once for the lawnmower race.') },
    { at: 'kermesse', d: { cam: 'prix', avec: ['firmin', 'ginette'] }, t: HT('La table des prix. Un nain de jardin doré, une coupe, et le jambon. Une nappe propre. Un gardien pour le jambon.', 'The prize table. A golden garden gnome, a cup, and the ham. A clean tablecloth. A guard for the ham.') },
    { w: 'ginette', at: 'kermesse', d: { cam: 'epaule', g: 'hanches', v: { sourire: 0.5 } }, t: HT('Ginette. Le nain est chez moi depuis six ans. Il regarde la télé avec moi. Il n\'a pas envie de déménager.', 'Ginette. That gnome has lived at my place for six years. He watches telly with me. He doesn\'t want to move.') },
    { w: 'hero', at: 'kermesse', ask: [
      { t: HT('Il aura une belle vue chez moi.', 'He\'ll have a nice view at mine.'), fx: { rep: 2 }, then: [{ w: 'ginette', at: 'kermesse', d: { cam: 'gros', g: 'pointe', v: { sourire: 0.7, haut: 0.3 } }, t: HT('Oh, toi, je vais te tondre de près.', 'Oh, I\'m going to mow you nice and short.') }] },
      { t: HT('Elle monte à combien, la vôtre ?', 'How fast does yours go?'), fx: { rep: 1 }, then: [{ w: 'ginette', at: 'kermesse', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.6 } }, t: HT('Le notaire m\'a conseillé de ne pas répondre à cette question.', 'My solicitor advised me not to answer that question.') }] }
    ] }
  ],
  avance: [
    { w: 'firmin', d: { cam: 'deux', avec: ['ginette'], g: 'tient_devant', obj: 'papier', v: { sourire: 0.5 } }, t: HT('J\'ai signé un arrêté. Le rond-point du village portera ton nom. Jusqu\'à dimanche prochain. Après, on verra le résultat.', 'I\'ve signed a decree. The village roundabout will bear your name. Until next Sunday. After that, we\'ll see how you do.') },
    { w: 'ginette', d: { cam: 'gros', g: 'bras_croises', v: { sourire: 0.4 } }, t: HT('Un rond-point. Moi, j\'ai eu un banc. Bon. J\'ai mis le nain près de la porte. Au cas où.', 'A roundabout. I got a bench. Fine. I\'ve moved the gnome closer to the door. Just in case.') }
  ],
  win: gagneSport('firmin', 'applaudit', HT('Première victoire ! Au nom de la commune, je te remets ce jambon. Je l\'ai gardé moi-même. Il en manque une tranche.', 'First win! On behalf of the village, I hand you this ham. I guarded it myself. There\'s a slice missing.')),
  pod: podiumSport('firmin', HT('Un podium ! La fanfare ne connaît qu\'un seul morceau. Tu vas l\'entendre trois fois.', 'A podium! The brass band only knows one tune. You\'re going to hear it three times.'))
});

/* Camions monstres : le stade, l'animatrice, les flammes */
persoSport('roxane', 'Roxane Tonnerre', HT('Animatrice du stade', 'Stadium announcer'), { sexe: 'f', age: 38, taille: 1.74, cheveux: 'long', chev: 'noir', visage: { pommettes: 0.4, bouche: 0.2 }, tenue: { type: 'costume', c1: 0xe8b820, c2: 0x16181d, cravate: false } }, { hair: '#15151a', hs: 'long', top: '#e8b820' });
recitSport('monster', {
  lieu: 'stade', chef: 'roxane',
  depart: [
    { at: 'affiche', d: { cam: 'affiche', avec: ['roxane'] }, t: HT('Camions monstres. Ce soir, ça saute. L\'affiche fait deux mètres. Un enfant la regarde depuis ce matin.', 'Monster trucks. Jumping tonight. The poster is six feet tall. A child has been staring at it since this morning.') },
    { w: 'roxane', at: 'affiche', d: { cam: 'deux', g: 'hanches', v: { sourire: 0.6 } }, t: HT('Roxane Tonnerre. C\'est mon vrai nom. Il me manque un pilote pour ce soir. Tu as le vertige ?', 'Roxane Tonnerre. It\'s my real name. I\'m one driver short tonight. Are you scared of heights?') },
    { at: 'stade', d: { cam: 'camion', avec: ['roxane'] }, t: HT('Des roues plus hautes que toi. Il y a une échelle pour monter. Il n\'y en a pas pour descendre.', 'Wheels taller than you. There\'s a ladder to climb in. There isn\'t one to get out.') },
    { w: 'hero', at: 'stade', ask: [
      { t: HT('Je dois écraser tout ça ?', 'I have to crush all that?'), fx: { rep: 1 }, then: [{ w: 'roxane', at: 'stade', d: { cam: 'gros', g: 'acclame', v: { sourire: 0.9, haut: 0.4 } }, t: HT('Pas tout ! Laisse la mienne. Elle est garée au bout. La bleue. Enfin, je crois.', 'Not all of it! Leave mine. It\'s parked at the end. The blue one. I think.') }] },
      { t: HT('Et si je me retourne ?', 'What if I roll over?'), fx: { rep: 1 }, then: [{ w: 'roxane', at: 'stade', d: { cam: 'gros', g: 'pouce', v: { sourire: 0.7 } }, t: HT('Tu fais un signe par la fenêtre. Le public adore. Ta mère, moins.', 'You wave through the window. The crowd loves it. Your mum, not so much.') }] }
    ] }
  ],
  avance: [
    { d: { cam: 'saut', avec: ['roxane'] }, t: HT('Le stade s\'est levé avant même que tu montes à l\'échelle. Ils crient un nom. Il te faut un moment pour comprendre que c\'est le tien.', 'The stadium stood up before you even climbed the ladder. They\'re shouting a name. It takes you a moment to realise it\'s yours.') },
    { w: 'roxane', d: { cam: 'gros', g: 'parle', obj: 'micro', v: { sourire: 0.7, haut: 0.3 } }, t: HT('Tu entends ? C\'est ça, une vedette. Demain, ton visage sera sur l\'affiche. J\'ai demandé qu\'on garde le nez.', 'Hear that? That\'s what a star sounds like. Tomorrow your face is on the poster. I asked them to keep the nose.') }
  ],
  win: gagneSport('roxane', 'acclame', HT('PREMIÈRE VICTOIRE ! Pardon. Je n\'ai plus de micro et je continue quand même.', 'FIRST WIN! Sorry. I don\'t have the microphone any more and I can\'t stop.')),
  pod: podiumSport('roxane', HT('Dans les trois ! Tu as écrasé onze voitures et une poubelle. La poubelle, c\'était de l\'improvisation. J\'ai adoré.', 'Top three! You crushed eleven cars and a bin. The bin was improvised. I loved it.'))
});

/* ---------- 5. LA CONFÉRENCE DE PRESSE (Game.showPress, 15v-career4.js) ---------- */
HIST_AT.presse = ['#1b2436', '#c8d0dc']; HIST_PLACES.presse = HT('Conférence de presse', 'Press conference');

/* ---------- 6. LES MOMENTS DE TOUTE CARRIÈRE (Game.storyChain, 15b-meta-ui.js) ----------
   Les textes et les conditions sont dans STORY (13b-meta.js) ; ici, la mise en scène. J = { c : la carrière, x : ce qui vient de se passer,
   chef : celui qui te parle dans ce sport, dit(d, w) : le texte du moment (w : dit par quelqu'un, sinon raconté), pil(id, rôle) : un pilote du plateau } */
const HERO_COUPE = { g: 'tient_devant', obj: 'coupe', v: { sourire: 0.95, haut: 0.3 } };
/* les lieux de nuit : une course de nuit ne se raconte pas en plein soleil, ni devant les voitures d'un autre sport (sinon : la salle de presse) */
const LIEU_NUIT = { kart: 'docks', freg: 'ville', fesp: 'ville', gp: 'ville', fe: 'ville', endu: 'stands', legends: 'motel', smod: 'motel', mod: 'motel', midget: 'motel', sprint: 'terre', drift: 'parking' };
const STORY_JEU = {
  prologue: (J) => ({ cards: [J.dit({ cam: 'large', qui: { h: { g: 'hanches', v: { haut: 0.4, sourire: 0.35 } } } })] }),
  boss_start: (J) => ({ cards: [J.dit({ cam: 'large', avec: ['sam'], qui: { sam: { g: 'essuie', v: { sourire: 0.4 } }, h: { g: 'hanches', v: { sourire: 0.4, haut: 0.3 } } } }),
    { w: 'sam', d: { cam: 'gros', g: 'pouce', v: { sourire: 0.6 } }, t: HT('Dis-moi juste comment je t\'appelle, maintenant. « Patron », ou je peux continuer à râler ?', 'Just tell me what to call you now. "Boss", or can I keep complaining?') }] }),
  boss_buy: (J) => ({ cards: [J.dit({ cam: 'deux', avec: ['sam'], qui: { sam: { g: 'hanches', v: { sourire: 0.4 } }, h: { g: 'mains_dos', v: { haut: 0.4, sourire: 0.3 } } } }),
    { w: 'sam', d: { cam: 'gros', g: 'parle', v: { sourire: 0.45 } }, t: HT('Voilà les clés. Il y en a douze. J\'en connais deux.', 'Here are the keys. There are twelve. I know what two of them do.') }] }),
  boss_podium: (J) => ({ at: 'gala', cards: [J.dit({ cam: 'deux', avec: ['sam', J.chef], qui: { h: HERO_COUPE, sam: { g: 'applaudit', v: { sourire: 0.9 } }, [J.chef]: { g: 'applaudit', v: { sourire: 0.8 } } } })] }),
  rival_intro: (J) => { const k = J.pil(J.c.rival, HT('Ton rival cette saison', 'Your rival this season')); return { cards: [J.dit({ cam: 'reac:' + k, avec: [k], qui: { [k]: { g: 'bras_croises', v: { sourire: 0.45, haut: 0.25 } }, h: { g: 'ecoute', v: { haut: 0.2 } } } }),
    { w: k, d: { cam: 'deux', g: 'hausse', v: { sourire: 0.35 }, qui: { h: { g: 'hanches', v: { sourire: 0.1, fronce: 0.15 } } } }, t: HT('Bienvenue. Profite bien de la vue : la plupart du temps, ce sera mon dos.', 'Welcome. Enjoy the view: most of the time, it\'ll be my back.') }] }; },
  first_race: (J) => ({ at: '@ici', cards: [J.dit({ cam: 'epaule', g: 'parle', v: { sourire: 0.35, haut: 0.2 }, qui: { h: { g: 'casque_bras', obj: 'casque', v: { sourire: 0.2 } } } }, J.chef)] }),
  first_podium: (J) => ({ at: '@ici', cards: [J.dit({ cam: 'deux', avec: ['lou'], qui: { h: HERO_COUPE, lou: { g: 'parle', obj: 'micro', v: { sourire: 0.6, haut: 0.3 } } } })] }),
  first_win: (J) => ({ at: '@ici', cards: [J.dit({ cam: 'deux', avec: ['lou', J.chef], qui: { h: HERO_COUPE, lou: { g: 'parle', obj: 'micro', v: { sourire: 0.6, haut: 0.4 } }, [J.chef]: { g: 'acclame', v: { sourire: 0.9 } } } })] }),
  first_dnf: (J) => ({ at: '@ici', cards: [J.dit({ cam: 'epaule', g: 'parle', v: { triste: 0.1, haut: 0.15 }, qui: { h: { g: 'casque_bras', obj: 'casque', v: { triste: 0.55 } } } }, J.chef)] }),
  rain_podium: (J) => ({ at: 'presse', cards: [J.dit({ cam: 'deux', avec: ['lou'], qui: { h: HERO_COUPE, lou: { g: 'parle', obj: 'micro', v: { sourire: 0.5, haut: 0.4 } } } })] }),
  night_race: (J) => ({ at: LIEU_NUIT[J.c.cat] || 'presse', cards: [J.dit({ cam: 'large', avec: [J.chef], qui: { h: { g: 'casque_bras', obj: 'casque', v: { haut: 0.4, sourire: 0.3 } }, [J.chef]: { g: 'mains_dos', v: { sourire: 0.3 } } } })] }),
  grudge: (J) => { const k = J.pil(J.x.grudge, HT('Ton nouveau rival', 'Your new rival')); return { at: '@ici', cards: [J.dit({ cam: 'reac:' + k, avec: [k], qui: { [k]: { g: 'bras_croises', v: { fronce: 0.6, triste: 0.1 } }, h: { g: 'ecoute', v: { triste: 0.15 } } } }),
    { w: k, d: { cam: 'epaule', g: 'pointe', v: { fronce: 0.55 } }, t: HT('Je n\'oublie jamais un numéro. Surtout pas le tien.', 'I never forget a number. Especially not yours.') }] }; },
  sponsor_choice: (J) => ({ avec: ['claire'], cards: [J.dit({ cam: 'deux', g: 'parle', obj: 'papier', v: { sourire: 0.35, haut: 0.2 } }, 'claire')], suite: {
    risk: [{ w: 'claire', d: { cam: 'gros', g: 'parle', v: { sourire: 0.45, haut: 0.2 } }, t: HT('Signé. L\'argent est déjà parti. Les résultats aussi : je les ai promis en ton nom.', 'Signed. The money is on its way. So are the results: I promised them in your name.') }],
    safe: [{ w: 'claire', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.4 } }, t: HT('Prudent. Ils auraient préféré l\'autre contrat. C\'est souvent bon signe.', 'Careful. They would have preferred the other deal. That\'s often a good sign.') }] } }),
  promotion: (J) => ({ cards: [J.dit({ cam: 'deux', g: 'pointe', v: { sourire: 0.6, haut: 0.3 }, qui: { h: { g: 'hanches', v: { sourire: 0.6 } } } }, J.chef)] }),
  relegation: (J) => ({ cards: [J.dit({ cam: 'epaule', g: 'parle', v: { triste: 0.15, sourire: 0.1 }, qui: { h: { g: 'poches', v: { triste: 0.5 } } } }, J.chef)] }),
  title: (J) => ({ at: 'gala', cards: [J.dit({ cam: 'deux', avec: ['lou', J.chef], qui: { h: HERO_COUPE, lou: { g: 'applaudit', v: { sourire: 0.8 } }, [J.chef]: { g: 'applaudit', v: { sourire: 0.85 } } } })] }),
  title_boss: (J) => ({ cards: [J.dit({ cam: 'deux', avec: ['sam'], qui: { h: HERO_COUPE, sam: { g: 'applaudit', v: { sourire: 0.9 } } } }),
    { w: 'sam', d: { cam: 'gros', g: 'montre', obj: 'papier', v: { sourire: 0.6 } }, t: HT('Trente lettres ce matin. Une vient de mon ancien patron. Je l\'ai mise de côté. Pour l\'encadrer.', 'Thirty letters this morning. One is from my old boss. I\'ve set it aside. To frame it.') }] }),
  offers: (J) => ({ cards: [J.dit({ cam: 'deux', g: 'parle', obj: 'papier', v: { sourire: 0.35, haut: 0.3 } }, 'claire')] }),
  rookie: (J) => { const id = Object.keys(J.c.drivers).find((i) => J.c.drivers[i].name === J.p.nu); if (!id) return null; const k = J.pil(+id, HT('Jeune talent', 'Young talent')); return { cards: [J.dit({ cam: 'deux', avec: [k], qui: { [k]: { g: 'casque_bras', obj: 'casque', v: { sourire: 0.5, haut: 0.3 } }, h: { g: 'bras_croises', v: { sourire: 0.25 } } } }),
    { w: k, d: { cam: 'gros', g: 'casque_bras', obj: 'casque', v: { sourire: 0.6, haut: 0.4 } }, t: HT('Je regarde tes courses depuis toujours. Enfin, depuis deux ans. Ça compte ?', 'I\'ve been watching your races forever. Well, for two years. Does that count?') }] }; },
  five_seasons: (J) => { const L = Object.keys(J.c.drivers).filter((i) => +i !== J.c.rival).sort((a, b) => J.c.drivers[a].age - J.c.drivers[b].age), k = J.pil(+L[0], HT('Pilote, première saison', 'Driver, first season')); return { cards: [J.dit({ cam: 'large', avec: [k], qui: { [k]: { g: 'casque_bras', obj: 'casque', v: { sourire: 0.4 } }, h: { g: 'hanches', v: { sourire: 0.4 } } } }),
    { w: k, d: { cam: 'epaule', g: 'casque_bras', obj: 'casque', v: { haut: 0.5, sourire: 0.2 } }, t: HT('Je peux te poser une question ? Comment tu fais pour ne pas avoir peur, juste avant le départ ?', 'Can I ask you something? How do you stop being scared, right before the start?') }] }; }
};
/* un moment de STORY devenu scène ; choix(id) : la réponse du joueur, quand il y en a une */
function storyScene(b, v, c, x, choix) {
  const R = RECIT_SPORT[c.cat], chef = R ? R.chef : 'odile', dit = (d, w) => Object.assign({ t: '{txt}', p: { txt: v.text }, d }, w ? { w } : {});
  const pil = (id, r) => { const d = c.drivers[id]; if (d.name === HIST_WHO.teo.n) return 'teo'; const k = 'd' + id; HIST_WHO[k] = { n: d.name, r, f: { skin: '#d8a982', hair: '#3a2a20', hs: 'short', top: TEAMS[Meta.teamOf(id, c)] ? TEAMS[Meta.teamOf(id, c)].col : '#3a4a5a', acc: '' } }; return k; };
  const s = (STORY_JEU[b.id] || (() => null))({ c, x: x || {}, p: v.params, chef, dit, pil }) || { cards: [dit({ cam: 'deux', avec: [chef] })] }, cards = s.cards.slice();
  if (b.choices) cards.push({ w: 'hero', p: v.params, d: { avec: s.avec || [chef] }, ask: b.choices.map((q) => ({ t: q.label, fait: () => choix(q.id), then: s.suite && s.suite[q.id] })) });
  return { id: '', at: s.at || '@sport', titre: v.title, moment: b.id, cards };
}
